@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  echo Python nao foi encontrado. Abra um terminal nesta pasta e execute: python -m http.server 8000
  pause
  exit /b 1
)
start "Combina Lab - Servidor local" cmd /k "cd /d ""%~dp0"" && py -m http.server 8000"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8000"
