@echo off
REM Offline Maps System - Automated Setup Script for Windows
REM This script will install and configure the entire application

echo ========================================
echo Offline Maps System - Automated Setup
echo ========================================
echo.

REM Check if Node.js is installed
echo Checking prerequisites...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

for /f "delims=" %%i in ('node -v') do set NODE_VERSION=%%i
echo [OK] Node.js %NODE_VERSION% found

REM Check npm
npm -v >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] npm is not installed
    pause
    exit /b 1
)

for /f "delims=" %%i in ('npm -v') do set NPM_VERSION=%%i
echo [OK] npm %NPM_VERSION% found
echo.

REM Install backend dependencies
echo Installing backend dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install backend dependencies
    cd ..
    pause
    exit /b 1
)
echo [OK] Backend dependencies installed
cd ..
echo.

REM Install frontend dependencies
echo Installing frontend dependencies...
cd frontend
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install frontend dependencies
    cd ..
    pause
    exit /b 1
)
echo [OK] Frontend dependencies installed
cd ..
echo.

REM Create environment files
echo Setting up environment configuration...

if not exist backend\.env (
    copy backend\.env.example backend\.env >nul
    echo [OK] Created backend\.env
) else (
    echo [WARNING] backend\.env already exists
)

if not exist frontend\.env (
    copy frontend\.env.example frontend\.env >nul
    echo [OK] Created frontend\.env
) else (
    echo [WARNING] frontend\.env already exists
)
echo.

REM Success message
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo To start the application:
echo.
echo 1. Start the backend (in one terminal):
echo    cd backend
echo    npm start
echo.
echo 2. Start the frontend (in another terminal):
echo    cd frontend
echo    npm start
echo.
echo The application will be available at:
echo    Frontend: http://localhost:3000
echo    Backend:  http://localhost:5000
echo.
echo Note: Keep both terminals running
echo.
echo For more information, see:
echo    - README.md - Full documentation
echo    - SETUP_GUIDE.md - Detailed setup instructions
echo    - API_DOCUMENTATION.md - API reference
echo.
echo Happy mapping!
echo.
pause
