# EnStore - Launch Full-Stack Development Servers (PowerShell)
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "  Starting EnStore Full-Stack Development Servers" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectDir = Split-Path -Parent $scriptDir

$pythonExe = if (Test-Path "$projectDir\.venv\Scripts\python.exe") {
    "$projectDir\.venv\Scripts\python.exe"
} elseif (Test-Path "$projectDir\myenv\Scripts\python.exe") {
    "$projectDir\myenv\Scripts\python.exe"
} else {
    "python"
}

# 1. Start Django Backend in a new terminal window
Write-Host "[1/2] Starting Django Backend on http://127.0.0.1:8000 ..." -ForegroundColor Green
Start-Process cmd.exe -ArgumentList "/k cd /d `"$projectDir\backend`" && `"$pythonExe`" manage.py runserver 127.0.0.1:8000"

# 2. Start React Frontend in a new terminal window
Write-Host "[2/2] Starting React Frontend on http://localhost:5173 ..." -ForegroundColor Green
Start-Process cmd.exe -ArgumentList "/k cd /d `"$projectDir\frontend`" && npm run dev"

Write-Host "`nBoth servers have been launched in separate windows!" -ForegroundColor Yellow
Write-Host "• Backend API: http://127.0.0.1:8000/" -ForegroundColor Gray
Write-Host "• Admin Panel: http://127.0.0.1:8000/admin/" -ForegroundColor Gray
Write-Host "• Frontend UI: http://localhost:5173/" -ForegroundColor Gray
Write-Host "Keep both terminal windows open while developing.`n" -ForegroundColor Yellow
