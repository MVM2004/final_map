@echo off
title Offline Maps Launcher
setlocal

echo ==========================================
echo   Starting Offline Maps System (v1.1)
echo ==========================================

:: Forcefully kill any process on port 5002 (Backend)
echo [CLEANUP] Ensuring Port 5002 is free...
netstat -ano | findstr :5002 > nul
if %errorlevel% equ 0 (
    echo [INFO] Old backend detected. Terminating...
    for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5002') do (
        taskkill /f /pid %%a > nul 2>&1
    )
    timeout /t 2 > nul
)

:: Forcefully kill any process on port 3002 (Frontend)
echo [CLEANUP] Ensuring Port 3002 is free...
netstat -ano | findstr :3002 > nul
if %errorlevel% equ 0 (
    echo [INFO] Old frontend instance detected. Terminating...
    for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3002') do (
        taskkill /f /pid %%a > nul 2>&1
    )
    timeout /t 1 > nul
)

echo.
echo 1. Starting Backend Server (Port 5002)...
:: Use /k so the window stays open for debugging
start "Offline Maps Backend" cmd /k "cd backend && node server.js"

:: Give backend more time to start (7 seconds)
echo Waiting for backend to initialize database...
timeout /t 7 /nobreak > nul

echo.
echo 2. Starting Frontend Application (Port 3002)...
start "Offline Maps Frontend" cmd /k "cd frontend && npm start"

echo.
echo ==========================================
echo   Application processes initiated.
echo.
echo   - Backend: http://localhost:5002
echo   - Frontend: http://localhost:3002
echo.
echo   Check the Backend window for "Database connected".
echo   If "Offline" appears on map, click RETRY.
echo ==========================================
echo.
pause
