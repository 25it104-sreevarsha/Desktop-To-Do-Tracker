@echo off
title LifeOS Dashboard Launcher
cd /d "%~dp0"

set PORT=5173
set URL=http://localhost:%PORT%/#/

powershell -NoProfile -Command "try { $c = New-Object Net.Sockets.TcpClient('127.0.0.1', %PORT%); $c.Close(); exit 0 } catch { exit 1 }"
if %errorlevel% neq 0 (
    echo Starting LifeOS local server...
    start "LifeOS Server" /min cmd /c "npm run dev -- --port %PORT%"
    timeout /t 3 /nobreak >nul
)

set EDGE="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
set CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"

if exist %EDGE% (
    start "" %EDGE% --app="%URL%" --window-size=1280,820
) else if exist %CHROME% (
    start "" %CHROME% --app="%URL%" --window-size=1280,820
) else (
    start "" "%URL%"
)
