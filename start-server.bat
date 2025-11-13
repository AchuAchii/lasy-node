@echo off
chcp 65001 >nul
echo Starting server...
cd /d "%~dp0"

REM Try to use node directly first
where node >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo Using Node.js directly...
    node server.js
) else (
    echo Node.js not found in PATH. Please check your installation.
    pause
    exit /b 1
)

pause

