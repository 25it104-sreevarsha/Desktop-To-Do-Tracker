# LifeOS Native Desktop Sticky Note (Windows WPF)
# - Borderless rounded translucent card (zero title bar, zero address bar)
# - Auto-shrinks height tightly around remaining tasks (SizeToContent="Height")
# - Sits strictly on the desktop wallpaper layer (HWND_BOTTOM), never over apps
# - Hidden from Alt+Tab and Taskbar (WS_EX_TOOLWINDOW)
# - Two-way synced with the LifeOS web dashboard via ..\lifeos-data.json

$ErrorActionPreference = "SilentlyContinue"

# Single-instance guard so double-clicking the launcher never spawns duplicates
$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, "Local\LifeOSDesktopStickyNoteMutex", [ref]$createdNew)
if (-not $createdNew) { exit 0 }

Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase

# Win32 helper: keep window strictly at desktop layer (behind normal apps) & hide from Alt+Tab
$win32Code = @"
using System;
using System.Runtime.InteropServices;

public static class DesktopLayerHelper {
    public const int GWL_STYLE = -16;
    public const int GWL_EXSTYLE = -20;
    public const int WS_CAPTION = 0x00C00000;
    public const int WS_SYSMENU = 0x00080000;
    public const int WS_THICKFRAME = 0x00040000;
    public const int WS_MINIMIZEBOX = 0x00020000;
    public const int WS_MAXIMIZEBOX = 0x00010000;
    public const int WS_EX_TOOLWINDOW = 0x00000080;
    public const int WS_EX_NOACTIVATE = 0x08000000;
    public const int WM_WINDOWPOSCHANGING = 0x0046;
    public static readonly IntPtr HWND_BOTTOM = new IntPtr(1);
    public const uint SWP_NOSIZE = 0x0001;
    public const uint SWP_NOMOVE = 0x0002;
    public const uint SWP_NOZORDER = 0x0004;
    public const uint SWP_NOACTIVATE = 0x0010;

    [StructLayout(LayoutKind.Sequential)]
    public struct WINDOWPOS {
        public IntPtr hwnd;
        public IntPtr hwndInsertAfter;
        public int x;
        public int y;
        public int cx;
        public int cy;
        public uint flags;
    }

    [DllImport("user32.dll")]
    public static extern int GetWindowLong(IntPtr hWnd, int nIndex);

    [DllImport("user32.dll")]
    public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);

    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
}
"@
Add-Type -TypeDefinition $win32Code

# Paths (auto-detects standalone %LocalAppData%\LifeOS install vs dev repo)
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$isStandalone = Test-Path (Join-Path $scriptDir "app\index.html")
if ($isStandalone) {
    $rootDir = $scriptDir
    $dataFile = Join-Path $scriptDir "lifeos-data.json"
    $posFile = Join-Path $scriptDir "widget-pos.json"
    $dashboardLauncher = Join-Path $scriptDir "Launch-Dashboard-Silent.vbs"
} else {
    $rootDir = Split-Path -Parent $scriptDir
    $dataFile = Join-Path $rootDir "lifeos-data.json"
    $posFile = Join-Path $scriptDir "widget-pos.json"
    $dashboardLauncher = Join-Path $rootDir "Launch LifeOS Dashboard.bat"
}

# Safe Unicode emojis (no PowerShell 5.1 encoding glitches)
$emojiPuzzle = [char]::ConvertFromUtf32(0x1F9E9)
$emojiJp     = [char]::ConvertFromUtf32(0x1F1EF) + [char]::ConvertFromUtf32(0x1F1F5)
$emojiTv     = [char]::ConvertFromUtf32(0x1F4FA)
$emojiBook   = [char]::ConvertFromUtf32(0x1F4D8)
$emojiSpark  = [char]::ConvertFromUtf32(0x2728)
$emojiCheck  = [char]0x2713

function Get-EpochMs {
    return [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
}

function Get-LogicalToday {
    param([int]$dayStartHour = 4)
    $now = Get-Date
    if ($now.Hour -lt $dayStartHour) {
        $now = $now.AddDays(-1)
    }
    return $now.ToString("yyyy-MM-dd")
}

function New-DefaultState {
    return [ordered]@{
        version   = 2
        updatedAt = (Get-EpochMs)
        tasks     = @()
        routines  = @(
            [ordered]@{ id = "rt_leetcode_daily"; title = "LeetCode Problem"; emoji = $emojiPuzzle; color = "violet"; kind = "counter"; targetCount = 4; unitLabel = "problems"; mandatory = $true; autoLink = "leetcode"; progressByDay = [ordered]@{} },
            [ordered]@{ id = "rt_japanese_1h"; title = "Japanese - 1 hour"; emoji = $emojiJp; color = "pink"; kind = "timed"; targetCount = 1; durationMinutes = 60; mandatory = $true; progressByDay = [ordered]@{} },
            [ordered]@{ id = "rt_todays_course"; title = "Today's Course"; emoji = $emojiTv; color = "cyan"; kind = "check"; targetCount = 1; mandatory = $true; progressByDay = [ordered]@{} }
        )
        courses   = @()
        timetable = [ordered]@{ mode = "sequence"; sequenceIndex = 0; subjects = @() }
        habits    = @()
        leetcode  = @()
        notes     = @()
        profile   = [ordered]@{ name = "Siya"; handle = "@siya.builds"; avatarSeed = "siya"; level = 1; xp = 0; xpToNext = 200; streak = 0; longestStreak = 0; achievements = @() }
        settings  = [ordered]@{ dayStartHour = 4; taskReminders = $true; habitStreakAlerts = $true; dailyDigest = $true; widgetOpacity = 0.88; widgetCompact = $false; widgetShowCompleted = $false }
    }
}

function Save-JsonAtomic {
    param([string]$path, $obj)
    $json = $obj | ConvertTo-Json -Depth 16
    $tmp = "$path.tmp"
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($tmp, $json, $utf8NoBom)
    Move-Item -Path $tmp -Destination $path -Force
}

function Load-LifeOSState {
    if (-not (Test-Path $dataFile)) {
        $def = New-DefaultState
        Save-JsonAtomic -path $dataFile -obj $def
    }
    try {
        $raw = [System.IO.File]::ReadAllText($dataFile, [System.Text.Encoding]::UTF8)
        return $raw | ConvertFrom-Json
    } catch {
        return $null
    }
}

function Ensure-NoteProp {
    param($obj, [string]$name, $value)
    if ($null -eq $obj.PSObject.Properties[$name]) {
        $obj | Add-Member -NotePropertyName $name -NotePropertyValue $value -Force
    } else {
        $obj.$name = $value
    }
}

function Add-XpSafe {
    param($state, [int]$amount)
    if ($null -eq $state.profile) { return }
    [int]$xp = $state.profile.xp + $amount
    [int]$lvl = $state.profile.level
    [int]$next = [math]::Max(50, [int]$state.profile.xpToNext)
    while ($xp -ge $next) {
        $xp -= $next
        $lvl += 1
        $next = [math]::Round($next * 1.15)
    }
    Ensure-NoteProp $state.profile "xp" $xp
    Ensure-NoteProp $state.profile "level" $lvl
    Ensure-NoteProp $state.profile "xpToNext" $next
}

function Get-AccentHex {
    param([string]$name)
    switch ($name) {
        "violet" { return "#7c6cff" }
        "pink"   { return "#ff6fa5" }
        "amber"  { return "#ffb454" }
        default  { return "#4cd3c2" }
    }
}

function Get-PriorityHex {
    param([string]$p)
    switch ($p) {
        "Critical" { return "#ff6fa5" }
        "High"     { return "#ffb454" }
        "Medium"   { return "#4cd3c2" }
        default    { return "#7c6cff" }
    }
}

# Saved position & lock state
$workArea = [System.Windows.SystemParameters]::WorkArea
$widgetCfg = [ordered]@{
    left    = [math]::Max(24, $workArea.Right - 294)
    top     = 36
    locked  = $false
    opacity = 0.92
    bgStyle = "light"
}
if (Test-Path $posFile) {
    try {
        $loadedPos = [System.IO.File]::ReadAllText($posFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
        if ($null -ne $loadedPos.left)    { $widgetCfg.left = [double]$loadedPos.left }
        if ($null -ne $loadedPos.top)     { $widgetCfg.top = [double]$loadedPos.top }
        if ($null -ne $loadedPos.locked)  { $widgetCfg.locked = [bool]$loadedPos.locked }
        if ($null -ne $loadedPos.opacity) { $widgetCfg.opacity = [double]$loadedPos.opacity }
        if ($null -ne $loadedPos.bgStyle) { $widgetCfg.bgStyle = [string]$loadedPos.bgStyle }
    } catch {}
}

function Save-WidgetCfg {
    Save-JsonAtomic -path $posFile -obj $widgetCfg
}

# XAML — Transparent wallpaper-merged floating task list (zero title bar, zero black box)
[xml]$xaml = @"
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title=""
        Width="264"
        SizeToContent="Height"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        ResizeMode="NoResize"
        ShowInTaskbar="False"
        ShowActivated="False"
        Topmost="False"
        FontFamily="Segoe UI">
    <Grid Margin="6">
        <!-- Optional glass backdrop (hidden in default 'clear' mode so wallpaper merges through) -->
        <Border x:Name="ShadowBorder" CornerRadius="20" Background="#24000000" Visibility="Collapsed" IsHitTestVisible="False">
            <Border.Effect>
                <BlurEffect Radius="12"/>
            </Border.Effect>
        </Border>

        <Border x:Name="CardBorder" CornerRadius="20" BorderThickness="0" Padding="6,6,6,2" Background="#01000000">
            <!-- Pure list of ONLY remaining items -->
            <StackPanel x:Name="ItemsPanel"/>
        </Border>
    </Grid>
</Window>
"@

$reader = New-Object System.Xml.XmlNodeReader $xaml
$window = [Windows.Markup.XamlReader]::Load($reader)
$itemsPanel = $window.FindName("ItemsPanel")
$cardBorder = $window.FindName("CardBorder")
$shadowBorder = $window.FindName("ShadowBorder")
$brushConv = New-Object System.Windows.Media.BrushConverter

function Apply-BackgroundStyle {
    param([string]$style)
    switch ($style) {
        "light" {
            $shadowBorder.Visibility = "Collapsed"
            $cardBorder.CornerRadius = New-Object System.Windows.CornerRadius(22)
            $cardBorder.Background = $brushConv.ConvertFromString("#220A0716")
            $cardBorder.BorderThickness = New-Object System.Windows.Thickness(1)
            $cardBorder.BorderBrush = $brushConv.ConvertFromString("#448B5CF6")
            $cardBorder.Padding = New-Object System.Windows.Thickness(10, 10, 10, 5)
        }
        "dark" {
            $shadowBorder.Visibility = "Visible"
            $cardBorder.Background = $brushConv.ConvertFromString("#980C101B")
            $cardBorder.BorderThickness = New-Object System.Windows.Thickness(1)
            $cardBorder.BorderBrush = $brushConv.ConvertFromString("#447C6CFF")
            $cardBorder.Padding = New-Object System.Windows.Thickness(11, 11, 11, 6)
        }
        default {
            $shadowBorder.Visibility = "Collapsed"
            # Nearly invisible hit-testable tint so dragging & right-click still work directly on wallpaper
            $cardBorder.Background = $brushConv.ConvertFromString("#01000000")
            $cardBorder.BorderThickness = New-Object System.Windows.Thickness(0)
            $cardBorder.Padding = New-Object System.Windows.Thickness(4, 4, 4, 0)
        }
    }
}
Apply-BackgroundStyle -style $widgetCfg.bgStyle

$window.Left = $widgetCfg.left
$window.Top = $widgetCfg.top
$window.Opacity = $widgetCfg.opacity

# Keep window frameless (no caption/X even near taskbar or on Win+D), hidden from Alt+Tab, and at desktop layer
$window.Add_SourceInitialized({
    $helper = New-Object System.Windows.Interop.WindowInteropHelper($window)
    $hwnd = $helper.Handle

    $style = [DesktopLayerHelper]::GetWindowLong($hwnd, [DesktopLayerHelper]::GWL_STYLE)
    $cleanStyle = $style -band (-bnot ([DesktopLayerHelper]::WS_CAPTION -bor [DesktopLayerHelper]::WS_SYSMENU -bor [DesktopLayerHelper]::WS_THICKFRAME -bor [DesktopLayerHelper]::WS_MINIMIZEBOX -bor [DesktopLayerHelper]::WS_MAXIMIZEBOX))
    [DesktopLayerHelper]::SetWindowLong($hwnd, [DesktopLayerHelper]::GWL_STYLE, $cleanStyle) | Out-Null

    $exStyle = [DesktopLayerHelper]::GetWindowLong($hwnd, [DesktopLayerHelper]::GWL_EXSTYLE)
    $newStyle = $exStyle -bor [DesktopLayerHelper]::WS_EX_TOOLWINDOW
    [DesktopLayerHelper]::SetWindowLong($hwnd, [DesktopLayerHelper]::GWL_EXSTYLE, $newStyle) | Out-Null

    [DesktopLayerHelper]::SetWindowPos(
        $hwnd,
        [DesktopLayerHelper]::HWND_BOTTOM,
        0, 0, 0, 0,
        ([DesktopLayerHelper]::SWP_NOMOVE -bor [DesktopLayerHelper]::SWP_NOSIZE -bor [DesktopLayerHelper]::SWP_NOACTIVATE)
    ) | Out-Null

    # Note: border itself doesn't need to steal focus; clicking items works cleanly via MouseLeftButtonUp
    $hwndSource = [System.Windows.Interop.HwndSource]::FromHwnd($hwnd)
    $wndProc = [System.Windows.Interop.HwndSourceHook]{
        param([IntPtr]$h, [int]$msg, [IntPtr]$wParam, [IntPtr]$lParam, [ref]$handled)
        if ($msg -eq [DesktopLayerHelper]::WM_WINDOWPOSCHANGING -and $lParam -ne [IntPtr]::Zero) {
            $pos = [System.Runtime.InteropServices.Marshal]::PtrToStructure($lParam, [type][DesktopLayerHelper+WINDOWPOS])
            $pos.hwndInsertAfter = [DesktopLayerHelper]::HWND_BOTTOM
            $pos.flags = $pos.flags -band (-bnot [DesktopLayerHelper]::SWP_NOZORDER)
            [System.Runtime.InteropServices.Marshal]::StructureToPtr($pos, $lParam, $false)
        }
        return [IntPtr]::Zero
    }
    $hwndSource.AddHook($wndProc)
})

# Drag anywhere on the sticky note (when unlocked) & remember position on wallpaper
$cardBorder.Add_MouseLeftButtonDown({
    param($s, $e)
    if (-not $widgetCfg.locked) {
        try {
            $window.DragMove()
            $widgetCfg.left = [math]::Round($window.Left)
            $widgetCfg.top = [math]::Round($window.Top)
            Save-WidgetCfg
        } catch {}
    }
})

# Minimal right-click context menu (keeps sticky note surface completely clean!)
$menu = New-Object System.Windows.Controls.ContextMenu

$miDash = New-Object System.Windows.Controls.MenuItem
$miDash.Header = "Open Dashboard"
$miDash.Add_Click({
    if (Test-Path $dashboardLauncher) {
        if ($dashboardLauncher.EndsWith(".vbs")) {
            Start-Process -FilePath "wscript.exe" -ArgumentList "`"$dashboardLauncher`""
        } else {
            Start-Process -FilePath $dashboardLauncher
        }
    }
})
$menu.Items.Add($miDash) | Out-Null

$miLock = New-Object System.Windows.Controls.MenuItem
$miLock.Header = if ($widgetCfg.locked) { "Unlock Position" } else { "Lock Position" }
$miLock.Add_Click({
    $widgetCfg.locked = -not $widgetCfg.locked
    $miLock.Header = if ($widgetCfg.locked) { "Unlock Position" } else { "Lock Position" }
    Save-WidgetCfg
})
$menu.Items.Add($miLock) | Out-Null

$miBg = New-Object System.Windows.Controls.MenuItem
$miBg.Header = "Background"
foreach ($opt in @(
    @{ label = "Clear (Wallpaper)"; key = "clear" },
    @{ label = "Light Glass"; key = "light" },
    @{ label = "Dark Glass"; key = "dark" }
)) {
    $sub = New-Object System.Windows.Controls.MenuItem
    $sub.Header = $opt.label
    $sub.Tag = $opt.key
    $sub.Add_Click({
        param($sender, $e)
        $widgetCfg.bgStyle = [string]$sender.Tag
        Apply-BackgroundStyle -style $widgetCfg.bgStyle
        Save-WidgetCfg
    })
    $miBg.Items.Add($sub) | Out-Null
}
$menu.Items.Add($miBg) | Out-Null

$miOpacity = New-Object System.Windows.Controls.MenuItem
$miOpacity.Header = "Transparency"
foreach ($pct in @(100, 88, 75, 60)) {
    $sub = New-Object System.Windows.Controls.MenuItem
    $sub.Header = "$pct%"
    $sub.Tag = $pct / 100.0
    $sub.Add_Click({
        param($sender, $e)
        $val = [double]$sender.Tag
        $widgetCfg.opacity = $val
        $window.Opacity = $val
        Save-WidgetCfg
    })
    $miOpacity.Items.Add($sub) | Out-Null
}
$menu.Items.Add($miOpacity) | Out-Null

$miResetPos = New-Object System.Windows.Controls.MenuItem
$miResetPos.Header = "Reset Position"
$miResetPos.Add_Click({
    $wa = [System.Windows.SystemParameters]::WorkArea
    $window.Left = [math]::Max(24, $wa.Right - 294)
    $window.Top = 36
    $widgetCfg.left = $window.Left
    $widgetCfg.top = $window.Top
    Save-WidgetCfg
})
$menu.Items.Add($miResetPos) | Out-Null

$menu.Items.Add((New-Object System.Windows.Controls.Separator)) | Out-Null

$miClose = New-Object System.Windows.Controls.MenuItem
$miClose.Header = "Close Sticky Note"
$miClose.Add_Click({ $window.Close() })
$menu.Items.Add($miClose) | Out-Null

$cardBorder.ContextMenu = $menu

# Shared shiny obsidian-purple aurora brushes (matches LifeOS theme)
function New-PillBackgroundBrush {
    param([bool]$hover = $false)
    $b = New-Object System.Windows.Media.LinearGradientBrush
    $b.StartPoint = New-Object System.Windows.Point(0, 0)
    $b.EndPoint = New-Object System.Windows.Point(1, 1)
    if ($hover) {
        $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#EE1A1238"), 0)))
        $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#EA2B1858"), 1)))
    } else {
        $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#E00D0A1E"), 0)))
        $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#D81C113C"), 1)))
    }
    return $b
}

function New-NeonBorderBrush {
    param([bool]$hover = $false)
    $b = New-Object System.Windows.Media.LinearGradientBrush
    $b.StartPoint = New-Object System.Windows.Point(0, 0)
    $b.EndPoint = New-Object System.Windows.Point(1, 1)
    if ($hover) {
        $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#FFA78BFA"), 0)))
        $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#DD4CD3C2"), 0.55)))
        $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#CCFF6FA5"), 1)))
    } else {
        $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#B88B5CF6"), 0)))
        $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#884CD3C2"), 0.6)))
        $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#77FF6FA5"), 1)))
    }
    return $b
}

function New-CheckGradientBrush {
    $b = New-Object System.Windows.Media.LinearGradientBrush
    $b.StartPoint = New-Object System.Windows.Point(0, 0)
    $b.EndPoint = New-Object System.Windows.Point(1, 1)
    $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#FF8B5CF6"), 0)))
    $b.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.ColorConverter]::ConvertFromString("#FF4CD3C2"), 1)))
    return $b
}

# Soft pill styling so tasks blend beautifully directly onto any wallpaper
function New-ItemRow {
    param(
        [string]$label,
        [string]$emoji,
        [string]$accentHex,
        [string]$badge,
        [scriptblock]$onClick
    )

    $border = New-Object System.Windows.Controls.Border
    $border.CornerRadius = New-Object System.Windows.CornerRadius(14)
    $border.Background = New-PillBackgroundBrush -hover $false
    $border.BorderBrush = New-NeonBorderBrush -hover $false
    $border.BorderThickness = New-Object System.Windows.Thickness(1.2)
    $border.Padding = New-Object System.Windows.Thickness(10, 8, 10, 8)
    $border.Margin = New-Object System.Windows.Thickness(0, 0, 0, 6)
    $border.Cursor = [System.Windows.Input.Cursors]::Hand

    $grid = New-Object System.Windows.Controls.Grid
    $c0 = New-Object System.Windows.Controls.ColumnDefinition; $c0.Width = "Auto"
    $c1 = New-Object System.Windows.Controls.ColumnDefinition; $c1.Width = "Auto"
    $c2 = New-Object System.Windows.Controls.ColumnDefinition; $c2.Width = "*"
    $c3 = New-Object System.Windows.Controls.ColumnDefinition; $c3.Width = "Auto"
    $grid.ColumnDefinitions.Add($c0)
    $grid.ColumnDefinitions.Add($c1)
    $grid.ColumnDefinitions.Add($c2)
    $grid.ColumnDefinitions.Add($c3)

    # Hollow circle checkbox
    $chk = New-Object System.Windows.Shapes.Ellipse
    $chk.Width = 14
    $chk.Height = 14
    $chk.Stroke = $brushConv.ConvertFromString($accentHex)
    $chk.StrokeThickness = 1.6
    $chk.Fill = [System.Windows.Media.Brushes]::Transparent
    $chk.VerticalAlignment = "Center"
    $chk.Margin = New-Object System.Windows.Thickness(0, 0, 8, 0)
    [System.Windows.Controls.Grid]::SetColumn($chk, 0)
    $grid.Children.Add($chk) | Out-Null

    if ($emoji) {
        $em = New-Object System.Windows.Controls.TextBlock
        $em.Text = $emoji
        $em.FontSize = 12
        $em.VerticalAlignment = "Center"
        $em.Margin = New-Object System.Windows.Thickness(0, 0, 6, 0)
        [System.Windows.Controls.Grid]::SetColumn($em, 1)
        $grid.Children.Add($em) | Out-Null
    }

    $tb = New-Object System.Windows.Controls.TextBlock
    $tb.Text = $label
    $tb.FontSize = 12.2
    $tb.FontWeight = "Medium"
    $tb.Foreground = $brushConv.ConvertFromString("#F5F7FF")
    $tb.TextTrimming = "CharacterEllipsis"
    $tb.VerticalAlignment = "Center"
    $txtShadow = New-Object System.Windows.Media.Effects.DropShadowEffect
    $txtShadow.Color = [System.Windows.Media.Colors]::Black
    $txtShadow.BlurRadius = 5
    $txtShadow.ShadowDepth = 0
    $txtShadow.Opacity = 0.55
    $tb.Effect = $txtShadow
    [System.Windows.Controls.Grid]::SetColumn($tb, 2)
    $grid.Children.Add($tb) | Out-Null

    if ($badge) {
        $bg = New-Object System.Windows.Controls.TextBlock
        $bg.Text = $badge
        $bg.FontSize = 10
        $bg.FontFamily = New-Object System.Windows.Media.FontFamily("Consolas")
        $bg.Foreground = $brushConv.ConvertFromString("#9AA3BA")
        $bg.VerticalAlignment = "Center"
        $bg.Margin = New-Object System.Windows.Thickness(6, 0, 0, 0)
        [System.Windows.Controls.Grid]::SetColumn($bg, 3)
        $grid.Children.Add($bg) | Out-Null
    }

    $border.Child = $grid

    $border.Add_MouseEnter({
        $border.Background = New-PillBackgroundBrush -hover $true
        $border.BorderBrush = New-NeonBorderBrush -hover $true
        $chk.Fill = $brushConv.ConvertFromString("#44" + $accentHex.TrimStart('#'))
    }.GetNewClosure())

    $border.Add_MouseLeave({
        $border.Background = New-PillBackgroundBrush -hover $false
        $border.BorderBrush = New-NeonBorderBrush -hover $false
        $chk.Fill = [System.Windows.Media.Brushes]::Transparent
    }.GetNewClosure())

    # Prevent parent cardBorder DragMove() from swallowing the click
    $border.Add_MouseLeftButtonDown({
        param($sender, $e)
        $e.Handled = $true
    })

    $border.Add_MouseLeftButtonUp({
        param($sender, $e)
        $e.Handled = $true
        & $onClick
    }.GetNewClosure())

    return $border
}

# Grouped dark pill card with N clickable checkboxes underneath (e.g. LeetCode Problem -> 4 checkboxes)
function New-CounterCardRow {
    param(
        [string]$routineId,
        [string]$label,
        [string]$emoji,
        [string]$accentHex,
        [int]$currentCount,
        [int]$targetCount
    )

    $border = New-Object System.Windows.Controls.Border
    $border.CornerRadius = New-Object System.Windows.CornerRadius(14)
    $border.Background = New-PillBackgroundBrush -hover $false
    $border.BorderBrush = New-NeonBorderBrush -hover $false
    $border.BorderThickness = New-Object System.Windows.Thickness(1.2)
    $border.Padding = New-Object System.Windows.Thickness(10, 9, 10, 9)
    $border.Margin = New-Object System.Windows.Thickness(0, 0, 0, 6)

    $stack = New-Object System.Windows.Controls.StackPanel

    # Title row
    $hdr = New-Object System.Windows.Controls.Grid
    $c0 = New-Object System.Windows.Controls.ColumnDefinition; $c0.Width = "Auto"
    $c1 = New-Object System.Windows.Controls.ColumnDefinition; $c1.Width = "*"
    $c2 = New-Object System.Windows.Controls.ColumnDefinition; $c2.Width = "Auto"
    $hdr.ColumnDefinitions.Add($c0)
    $hdr.ColumnDefinitions.Add($c1)
    $hdr.ColumnDefinitions.Add($c2)

    if ($emoji) {
        $em = New-Object System.Windows.Controls.TextBlock
        $em.Text = $emoji
        $em.FontSize = 12
        $em.VerticalAlignment = "Center"
        $em.Margin = New-Object System.Windows.Thickness(0, 0, 6, 0)
        [System.Windows.Controls.Grid]::SetColumn($em, 0)
        $hdr.Children.Add($em) | Out-Null
    }

    $tb = New-Object System.Windows.Controls.TextBlock
    $tb.Text = $label
    $tb.FontSize = 12.2
    $tb.FontWeight = "Medium"
    $tb.Foreground = $brushConv.ConvertFromString("#F5F7FF")
    $tb.TextTrimming = "CharacterEllipsis"
    $tb.VerticalAlignment = "Center"
    [System.Windows.Controls.Grid]::SetColumn($tb, 1)
    $hdr.Children.Add($tb) | Out-Null

    $cnt = New-Object System.Windows.Controls.TextBlock
    $cnt.Text = "$currentCount/$targetCount"
    $cnt.FontSize = 10
    $cnt.FontWeight = "SemiBold"
    $cnt.FontFamily = New-Object System.Windows.Media.FontFamily("Consolas")
    $cnt.Foreground = $brushConv.ConvertFromString("#67E8F9")
    $cnt.VerticalAlignment = "Center"
    [System.Windows.Controls.Grid]::SetColumn($cnt, 2)
    $hdr.Children.Add($cnt) | Out-Null

    $stack.Children.Add($hdr) | Out-Null

    # Checkboxes row underneath
    $checksRow = New-Object System.Windows.Controls.StackPanel
    $checksRow.Orientation = "Horizontal"
    $checksRow.Margin = New-Object System.Windows.Thickness(18, 7, 0, 0)

    for ($i = 0; $i -lt $targetCount; $i++) {
        $isChecked = ($i -lt $currentCount)
        $box = New-Object System.Windows.Controls.Border
        $box.Width = 22
        $box.Height = 22
        $box.CornerRadius = New-Object System.Windows.CornerRadius(6)
        $box.BorderThickness = New-Object System.Windows.Thickness(1.5)
        $box.Margin = New-Object System.Windows.Thickness(0, 0, 7, 0)
        $box.Cursor = [System.Windows.Input.Cursors]::Hand

        if ($isChecked) {
            $box.Background = New-CheckGradientBrush
            $box.BorderBrush = $brushConv.ConvertFromString("#FFA78BFA")
            $mark = New-Object System.Windows.Controls.TextBlock
            $mark.Text = [string]$emojiCheck
            $mark.FontSize = 12
            $mark.FontWeight = "Bold"
            $mark.Foreground = [System.Windows.Media.Brushes]::White
            $mark.HorizontalAlignment = "Center"
            $mark.VerticalAlignment = "Center"
            $box.Child = $mark
        } else {
            $box.Background = $brushConv.ConvertFromString("#288B5CF6")
            $box.BorderBrush = $brushConv.ConvertFromString("#99A78BFA")
        }

        # Prevent parent cardBorder DragMove() from swallowing checkbox clicks
        $box.Add_MouseLeftButtonDown({
            param($sender, $e)
            $e.Handled = $true
        })

        $rid = $routineId
        $delta = if ($isChecked) { -1 } else { 1 }
        $box.Add_MouseLeftButtonUp({
            param($sender, $e)
            $e.Handled = $true
            Set-RoutineDelta -routineId $rid -delta $delta
        }.GetNewClosure())

        $checksRow.Children.Add($box) | Out-Null
    }

    $stack.Children.Add($checksRow) | Out-Null
    $border.Child = $stack
    return $border
}

$script:lastWriteTicks = 0L
$script:lastRenderedDay = ""

function Set-RoutineDelta {
    param([string]$routineId, [int]$delta = 1)
    $st = Load-LifeOSState
    if ($null -eq $st) { return }
    $day = Get-LogicalToday -dayStartHour ([int]$st.settings.dayStartHour)
    foreach ($r in $st.routines) {
        if ($r.id -eq $routineId) {
            if ($null -eq $r.progressByDay) {
                $r | Add-Member -NotePropertyName "progressByDay" -NotePropertyValue ([pscustomobject]@{}) -Force
            }
            $cur = 0
            $prop = $r.progressByDay.PSObject.Properties[$day]
            if ($null -ne $prop) { $cur = [int]$prop.Value }
            $target = [math]::Max(1, [int]$r.targetCount)
            $nextVal = [math]::Max(0, [math]::Min($target, $cur + $delta))
            Ensure-NoteProp $r.progressByDay $day $nextVal
            if ($delta -gt 0 -and $nextVal -ge $target) { Add-XpSafe -state $st -amount 25 } elseif ($delta -gt 0) { Add-XpSafe -state $st -amount 5 }
            break
        }
    }
    Ensure-NoteProp $st "updatedAt" (Get-EpochMs)
    Save-JsonAtomic -path $dataFile -obj $st
    Render-Widget -force $true
}

function Complete-Routine {
    param([string]$routineId)
    $st = Load-LifeOSState
    if ($null -eq $st) { return }
    $day = Get-LogicalToday -dayStartHour ([int]$st.settings.dayStartHour)
    foreach ($r in $st.routines) {
        if ($r.id -eq $routineId) {
            if ($null -eq $r.progressByDay) {
                $r | Add-Member -NotePropertyName "progressByDay" -NotePropertyValue ([pscustomobject]@{}) -Force
            }
            $cur = 0
            $prop = $r.progressByDay.PSObject.Properties[$day]
            if ($null -ne $prop) { $cur = [int]$prop.Value }
            $target = [math]::Max(1, [int]$r.targetCount)
            $nextVal = if ($r.kind -eq "counter") { [math]::Min($target, $cur + 1) } else { $target }
            Ensure-NoteProp $r.progressByDay $day $nextVal
            if ($nextVal -ge $target) { Add-XpSafe -state $st -amount 25 } else { Add-XpSafe -state $st -amount 5 }
            break
        }
    }
    Ensure-NoteProp $st "updatedAt" (Get-EpochMs)
    Save-JsonAtomic -path $dataFile -obj $st
    Render-Widget -force $true
}

function Complete-Subject {
    param([string]$subjectId)
    $st = Load-LifeOSState
    if ($null -eq $st) { return }
    $day = Get-LogicalToday -dayStartHour ([int]$st.settings.dayStartHour)
    foreach ($s in $st.timetable.subjects) {
        if ($s.id -eq $subjectId) {
            $list = @($s.completedDays)
            if ($list -notcontains $day) {
                $list = @($day) + $list
                Ensure-NoteProp $s "completedDays" $list
                Add-XpSafe -state $st -amount 25
            }
            break
        }
    }
    Ensure-NoteProp $st "updatedAt" (Get-EpochMs)
    Save-JsonAtomic -path $dataFile -obj $st
    Render-Widget -force $true
}

function Complete-Course {
    param([string]$courseId)
    $st = Load-LifeOSState
    if ($null -eq $st) { return }
    $day = Get-LogicalToday -dayStartHour ([int]$st.settings.dayStartHour)
    foreach ($c in $st.courses) {
        if ($c.id -eq $courseId) {
            Ensure-NoteProp $c "completedDay" $day
            Ensure-NoteProp $c "assignedDay" $day
            Add-XpSafe -state $st -amount 20
            break
        }
    }
    Ensure-NoteProp $st "updatedAt" (Get-EpochMs)
    Save-JsonAtomic -path $dataFile -obj $st
    Render-Widget -force $true
}

function Complete-Task {
    param([string]$taskId)
    $st = Load-LifeOSState
    if ($null -eq $st) { return }
    foreach ($t in $st.tasks) {
        if ($t.id -eq $taskId) {
            Ensure-NoteProp $t "status" "Completed"
            Ensure-NoteProp $t "progress" 100
            Add-XpSafe -state $st -amount 25
            break
        }
    }
    Ensure-NoteProp $st "updatedAt" (Get-EpochMs)
    Save-JsonAtomic -path $dataFile -obj $st
    Render-Widget -force $true
}

function Render-Widget {
    param([bool]$force = $false)

    $st = Load-LifeOSState
    if ($null -eq $st) { return }

    $dayStart = 4
    if ($null -ne $st.settings -and $null -ne $st.settings.dayStartHour) {
        $dayStart = [int]$st.settings.dayStartHour
    }
    $today = Get-LogicalToday -dayStartHour $dayStart

    $fileTicks = 0L
    if (Test-Path $dataFile) {
        $fileTicks = (Get-Item $dataFile).LastWriteTimeUtc.Ticks
    }
    if (-not $force -and $fileTicks -eq $script:lastWriteTicks -and $today -eq $script:lastRenderedDay) {
        return
    }
    $script:lastWriteTicks = $fileTicks
    $script:lastRenderedDay = $today

    $itemsPanel.Children.Clear()
    $remaining = 0

    # 1. Remaining daily routines
    if ($null -ne $st.routines) {
        foreach ($r in $st.routines) {
            $prog = 0
            if ($null -ne $r.progressByDay) {
                $prop = $r.progressByDay.PSObject.Properties[$today]
                if ($null -ne $prop) { $prog = [int]$prop.Value }
            }
            $target = [math]::Max(1, [int]$r.targetCount)
            if ($prog -lt $target) {
                $rid = [string]$r.id
                if ($r.kind -eq "counter" -and $target -gt 1) {
                    $row = New-CounterCardRow -routineId $rid -label ([string]$r.title) -emoji ([string]$r.emoji) -accentHex (Get-AccentHex $r.color) -currentCount $prog -targetCount $target
                } else {
                    $badge = if ($r.kind -eq "timed" -and $r.durationMinutes) { "$($r.durationMinutes)m" } else { "" }
                    $row = New-ItemRow -label ([string]$r.title) -emoji ([string]$r.emoji) -accentHex (Get-AccentHex $r.color) -badge $badge -onClick ({ Complete-Routine -routineId $rid }.GetNewClosure())
                }
                $itemsPanel.Children.Add($row) | Out-Null
                $remaining++
            }
        }
    }

    # 2. Subject of the Day (if any added & not yet completed today)
    if ($null -ne $st.timetable -and $null -ne $st.timetable.subjects -and @($st.timetable.subjects).Count -gt 0) {
        $subs = @($st.timetable.subjects)
        $sub = $null
        if ($st.timetable.mode -eq "weekday") {
            $dow = [int](Get-Date $today).DayOfWeek
            foreach ($s in $subs) {
                if (@($s.weekdays) -contains $dow) { $sub = $s; break }
            }
        } else {
            $idx = [int]$st.timetable.sequenceIndex % $subs.Count
            if ($idx -lt 0) { $idx += $subs.Count }
            $sub = $subs[$idx]
        }
        if ($null -ne $sub) {
            $doneSub = @($sub.completedDays) -contains $today
            if (-not $doneSub) {
                $sid = [string]$sub.id
                $sem = if ($sub.emoji) { [string]$sub.emoji } else { $emojiBook }
                $row = New-ItemRow -label ([string]$sub.name) -emoji $sem -accentHex "#ffb454" -badge "subject" -onClick ({ Complete-Subject -subjectId $sid }.GetNewClosure())
                $itemsPanel.Children.Add($row) | Out-Null
                $remaining++
            }
        }
    }

    # 3. Course of the Day (if pinned today or next unwatched in queue)
    if ($null -ne $st.courses -and @($st.courses).Count -gt 0) {
        $course = $null
        foreach ($c in $st.courses) {
            if ($c.assignedDay -eq $today) { $course = $c; break }
        }
        if ($null -eq $course) {
            foreach ($c in $st.courses) {
                if ($c.completedDay -eq $today) { $course = $c; break }
            }
        }
        if ($null -eq $course) {
            foreach ($c in $st.courses) {
                if (-not $c.completedDay) { $course = $c; break }
            }
        }
        if ($null -ne $course -and $course.completedDay -ne $today) {
            $cid = [string]$course.id
            $row = New-ItemRow -label ([string]$course.title) -emoji $emojiTv -accentHex "#4cd3c2" -badge ([string]$course.platform) -onClick ({ Complete-Course -courseId $cid }.GetNewClosure())
            $itemsPanel.Children.Add($row) | Out-Null
            $remaining++
        }
    }

    # 4. Manual tasks due today (remaining only)
    if ($null -ne $st.tasks) {
        foreach ($t in $st.tasks) {
            if ($t.dueDate -eq $today -and $t.status -ne "Completed" -and $t.status -ne "Cancelled") {
                $tid = [string]$t.id
                $row = New-ItemRow -label ([string]$t.title) -emoji "" -accentHex (Get-PriorityHex $t.priority) -badge "" -onClick ({ Complete-Task -taskId $tid }.GetNewClosure())
                $itemsPanel.Children.Add($row) | Out-Null
                $remaining++
            }
        }
    }

    if ($remaining -eq 0) {
        $doneTb = New-Object System.Windows.Controls.TextBlock
        $doneTb.Text = "$emojiSpark  All done for today"
        $doneTb.FontSize = 12
        $doneTb.Foreground = $brushConv.ConvertFromString("#4ADE80")
        $doneTb.HorizontalAlignment = "Center"
        $doneTb.Margin = New-Object System.Windows.Thickness(0, 6, 0, 9)
        $itemsPanel.Children.Add($doneTb) | Out-Null
    }
}

# Initial draw
Render-Widget -force $true

# Lightweight timer polls lifeos-data.json every 1.2s so Dashboard changes appear live
$timer = New-Object System.Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromMilliseconds(1200)
$timer.Add_Tick({ Render-Widget -force $false })
$timer.Start()

$window.Add_Closed({
    $timer.Stop()
    if ($null -ne $mutex) {
        $mutex.ReleaseMutex() | Out-Null
        $mutex.Dispose()
    }
})

$window.ShowDialog() | Out-Null
