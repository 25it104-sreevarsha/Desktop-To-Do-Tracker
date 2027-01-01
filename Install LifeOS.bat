@echo off
title Install LifeOS Sticky Note (~1 MB standalone)
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0desktop-widget\Install-LifeOS.ps1"
echo.
pause
