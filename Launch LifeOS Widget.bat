@echo off
cd /d "%~dp0"

REM Launch the native borderless Windows Desktop Sticky Note (sits behind apps, no title bar, auto-shrinks!)
start "" wscript.exe "%~dp0desktop-widget\Launch-Widget-Silent.vbs"
