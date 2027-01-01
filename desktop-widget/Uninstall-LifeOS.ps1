# Cleanly uninstalls LifeOS standalone sticky note & dashboard (~1 MB)
Add-Type -AssemblyName PresentationFramework

$installDir = Join-Path $env:LOCALAPPDATA "LifeOS"
$startupLnk = Join-Path ([Environment]::GetFolderPath("Startup")) "LifeOS Sticky Note.lnk"
$desktopLnk = Join-Path ([Environment]::GetFolderPath("Desktop")) "LifeOS Dashboard.lnk"
$desktopWidgetLnk = Join-Path ([Environment]::GetFolderPath("Desktop")) "LifeOS Sticky Note.lnk"
$regPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\LifeOS"

$answer = [System.Windows.MessageBox]::Show(
    "Uninstall LifeOS Sticky Note & Dashboard?`n`nThis will stop the widget, remove shortcuts, and delete $installDir (including local tasks).",
    "Uninstall LifeOS",
    [System.Windows.MessageBoxButton]::YesNo,
    [System.Windows.MessageBoxImage]::Question
)
if ($answer -ne [System.Windows.MessageBoxResult]::Yes) { exit 0 }

# Stop running widget / local server processes
Get-CimInstance Win32_Process | Where-Object {
    $_.Name -eq "powershell.exe" -and $_.ProcessId -ne $PID -and (
        $_.CommandLine -like "*LifeOS-Widget.ps1*" -or
        $_.CommandLine -like "*LifeOS-Server.ps1*"
    )
} | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
}

# Remove shortcuts and Windows Apps uninstall entry
foreach ($f in @($startupLnk, $desktopLnk, $desktopWidgetLnk)) {
    if (Test-Path $f) { Remove-Item -Path $f -Force -ErrorAction SilentlyContinue }
}
if (Test-Path $regPath) {
    Remove-Item -Path $regPath -Recurse -Force -ErrorAction SilentlyContinue
}

# Remove install folder via a short detached cmd so this script can delete its own folder cleanly
if (Test-Path $installDir) {
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c ping 127.0.0.1 -n 2 >nul & rmdir /s /q `"$installDir`"" -WindowStyle Hidden
}

[System.Windows.MessageBox]::Show(
    "LifeOS has been completely uninstalled.",
    "Uninstall LifeOS",
    [System.Windows.MessageBoxButton]::OK,
    [System.Windows.MessageBoxImage]::Information
) | Out-Null
