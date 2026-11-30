@echo off
title EnStore Dev Server Launcher
echo ====================================================
echo Starting EnStore Full-Stack Development Servers
echo ====================================================

set SCRIPT_DIR=%~dp0
for %%I in ("%SCRIPT_DIR%..") do set PROJECT_DIR=%%~fI
cd /d "%PROJECT_DIR%"

if exist "%PROJECT_DIR%\.venv\Scripts\python.exe" (
    set PYTHON_EXE=%PROJECT_DIR%\.venv\Scripts\python.exe
) else if exist "%PROJECT_DIR%\myenv\Scripts\python.exe" (
    set PYTHON_EXE=%PROJECT_DIR%\myenv\Scripts\python.exe
) else (
    set PYTHON_EXE=python
)

echo [1/2] Starting Django REST Backend on http://127.0.0.1:8000 ...
start "EnStore Backend (Django REST)" cmd /k "cd /d "%PROJECT_DIR%\backend" && "%PYTHON_EXE%" manage.py runserver 127.0.0.1:8000"

echo [2/2] Starting React + Vite Frontend on http://localhost:5173 ...
start "EnStore Frontend (React Vite)" cmd /k "cd /d "%PROJECT_DIR%\frontend" && npm run dev"

echo.
echo ====================================================
echo Both servers are launching in separate windows!
echo - Backend API:    http://127.0.0.1:8000/
echo - Admin Panel:    http://127.0.0.1:8000/admin/
echo - Frontend UI:    http://localhost:5173/
echo ====================================================
echo.
echo Keep those terminal windows open while developing.
echo Press any key to close this launcher window.
pause >nul
