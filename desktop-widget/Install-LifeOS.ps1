# Installs LifeOS as a tiny (~1 MB) standalone Windows app in %LocalAppData%\LifeOS\
# Zero extra installs, no dev folder required after install, auto-starts sticky note on login,
# and registers a clean Uninstall entry in Windows Settings -> Apps.

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptDir
$distDir = Join-Path $repoRoot "dist"
$installDir = Join-Path $env:LOCALAPPDATA "LifeOS"
$appDir = Join-Path $installDir "app"

if (-not (Test-Path (Join-Path $distDir "index.html"))) {
    Push-Location $repoRoot
    if (-not (Test-Path (Join-Path $repoRoot "node_modules"))) {
        Write-Host "Installing dependencies (first-time build)..." -ForegroundColor Cyan
        npm install
    }
    Write-Host "Building LifeOS dashboard (dist\) first..." -ForegroundColor Cyan
    npm run build
    Pop-Location
    if (-not (Test-Path (Join-Path $distDir "index.html"))) {
        throw "dist\index.html not found. Please install Node.js and run 'npm install && npm run build' first."
    }
}

# Stop any running old instance before updating files
Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
    $_.Name -eq "powershell.exe" -and $_.ProcessId -ne $PID -and (
        $_.CommandLine -match '-File\s+.*LifeOS-(Widget|Server)\.ps1'
    )
} | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
}
Start-Sleep -Milliseconds 300

# Create install folder
New-Item -ItemType Directory -Path $installDir -Force | Out-Null
if (Test-Path $appDir) { Remove-Item -Path $appDir -Recurse -Force }
Copy-Item -Path $distDir -Destination $appDir -Recurse -Force

# Copy tiny runtime scripts + custom app icon
$runtimeFiles = @(
    "LifeOS-Widget.ps1",
    "LifeOS-Server.ps1",
    "Open-Dashboard.ps1",
    "Launch-Widget-Silent.vbs",
    "Launch-Dashboard-Silent.vbs",
    "Uninstall-LifeOS.ps1",
    "lifeos.ico"
)
foreach ($f in $runtimeFiles) {
    $src = Join-Path $scriptDir $f
    if (Test-Path $src) {
        Copy-Item -Path $src -Destination (Join-Path $installDir $f) -Force
    }
}

# Preserve existing personal data if already installed or migrating from repo root
$targetData = Join-Path $installDir "lifeos-data.json"
$repoData = Join-Path $repoRoot "lifeos-data.json"
if (-not (Test-Path $targetData) -and (Test-Path $repoData)) {
    Copy-Item -Path $repoData -Destination $targetData -Force
}
$targetPos = Join-Path $installDir "widget-pos.json"
$repoPos = Join-Path $scriptDir "widget-pos.json"
if (-not (Test-Path $targetPos) -and (Test-Path $repoPos)) {
    Copy-Item -Path $repoPos -Destination $targetPos -Force
}

# Create Startup shortcut (auto-shows sticky note on Windows login) + Desktop Dashboard shortcut
$wsh = New-Object -ComObject WScript.Shell
$startupDir = [Environment]::GetFolderPath("Startup")
$desktopDir = [Environment]::GetFolderPath("Desktop")

$widgetVbs = Join-Path $installDir "Launch-Widget-Silent.vbs"
$dashVbs = Join-Path $installDir "Launch-Dashboard-Silent.vbs"

$iconPath = Join-Path $installDir "lifeos.ico"

$startupLnk = $wsh.CreateShortcut((Join-Path $startupDir "LifeOS Sticky Note.lnk"))
$startupLnk.TargetPath = "wscript.exe"
$startupLnk.Arguments = "`"$widgetVbs`""
$startupLnk.WorkingDirectory = $installDir
$startupLnk.Description = "LifeOS Desktop Sticky Note"
if (Test-Path $iconPath) { $startupLnk.IconLocation = "$iconPath,0" }
$startupLnk.Save()

$dashLnk = $wsh.CreateShortcut((Join-Path $desktopDir "LifeOS Dashboard.lnk"))
$dashLnk.TargetPath = "wscript.exe"
$dashLnk.Arguments = "`"$dashVbs`""
$dashLnk.WorkingDirectory = $installDir
$dashLnk.Description = "Open LifeOS Dashboard"
if (Test-Path $iconPath) { $dashLnk.IconLocation = "$iconPath,0" }
$dashLnk.Save()

$deskWidgetLnk = $wsh.CreateShortcut((Join-Path $desktopDir "LifeOS Sticky Note.lnk"))
$deskWidgetLnk.TargetPath = "wscript.exe"
$deskWidgetLnk.Arguments = "`"$widgetVbs`""
$deskWidgetLnk.WorkingDirectory = $installDir
$deskWidgetLnk.Description = "Show LifeOS Desktop Sticky Note"
if (Test-Path $iconPath) { $deskWidgetLnk.IconLocation = "$iconPath,0" }
$deskWidgetLnk.Save()

# Remove old repo-pointing Desktop shortcut if user created one pointing to To-Do-app
$oldShortcut = Join-Path $desktopDir "Launch LifeOS Widget.bat - Shortcut.lnk"
if (Test-Path $oldShortcut) { Remove-Item -Path $oldShortcut -Force -ErrorAction SilentlyContinue }

# Register clean Uninstall entry in Windows Settings -> Apps (current user, no admin needed)
$sizeBytes = (Get-ChildItem -Path $installDir -Recurse -File | Measure-Object Length -Sum).Sum
$sizeKB = [int][math]::Ceiling($sizeBytes / 1KB)
$uninstallCmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$(Join-Path $installDir 'Uninstall-LifeOS.ps1')`""
$regPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\LifeOS"
New-Item -Path $regPath -Force | Out-Null
Set-ItemProperty -Path $regPath -Name "DisplayName" -Value "LifeOS Sticky Note"
Set-ItemProperty -Path $regPath -Name "DisplayVersion" -Value "1.0.0"
Set-ItemProperty -Path $regPath -Name "Publisher" -Value "LifeOS"
Set-ItemProperty -Path $regPath -Name "InstallLocation" -Value $installDir
Set-ItemProperty -Path $regPath -Name "UninstallString" -Value $uninstallCmd
if (Test-Path $iconPath) { Set-ItemProperty -Path $regPath -Name "DisplayIcon" -Value "$iconPath,0" }
Set-ItemProperty -Path $regPath -Name "EstimatedSize" -Value $sizeKB -Type DWord
Set-ItemProperty -Path $regPath -Name "NoModify" -Value 1 -Type DWord
Set-ItemProperty -Path $regPath -Name "NoRepair" -Value 1 -Type DWord

# Launch sticky note right away
Start-Process -FilePath "wscript.exe" -ArgumentList "`"$widgetVbs`""

Write-Host ""
Write-Host "LifeOS installed successfully! (~$sizeKB KB total)" -ForegroundColor Green
Write-Host "  Location:  $installDir"
Write-Host "  Auto-start: Enabled (Windows Startup folder)"
Write-Host "  Uninstall: Windows Settings -> Apps -> LifeOS Sticky Note"
Write-Host "You can now safely delete this dev folder anytime." -ForegroundColor Cyan
