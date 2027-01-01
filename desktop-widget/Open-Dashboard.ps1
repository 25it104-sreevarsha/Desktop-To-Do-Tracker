# Ensures the tiny standalone LifeOS local server is running, then opens the Dashboard in app mode
$ErrorActionPreference = "SilentlyContinue"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$serverScript = Join-Path $scriptDir "LifeOS-Server.ps1"
$port = 48271
$url = "http://127.0.0.1:$port/#/"

function Test-PortOpen {
    try {
        $client = New-Object System.Net.Sockets.TcpClient("127.0.0.1", $port)
        $client.Close()
        return $true
    } catch {
        return $false
    }
}

if (-not (Test-PortOpen)) {
    Start-Process -FilePath "powershell.exe" `
        -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", "`"$serverScript`"") `
        -WindowStyle Hidden

    for ($i = 0; $i -lt 20; $i++) {
        Start-Sleep -Milliseconds 150
        if (Test-PortOpen) { break }
    }
}

$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"

if (Test-Path $edge) {
    Start-Process -FilePath $edge -ArgumentList @("--app=$url", "--window-size=1280,820")
} elseif (Test-Path $chrome) {
    Start-Process -FilePath $chrome -ArgumentList @("--app=$url", "--window-size=1280,820")
} else {
    Start-Process $url
}
