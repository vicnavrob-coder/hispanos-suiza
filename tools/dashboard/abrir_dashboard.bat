@echo off
chcp 65001 >nul
title Dashboard HispanosEnSuiza
cd /d "%~dp0"
set PYTHONIOENCODING=utf-8
echo.
echo   DASHBOARD DE HISPANOSENSUIZA
echo   Recogiendo datos de la web, Google, redes, usuarios y pagos (aprox. 1 minuto)...
echo.
python generar.py
if errorlevel 1 (
  echo.
  echo   Ha fallado la generacion. Avisa con una captura de esta ventana.
  pause
  exit /b 1
)
start "" "%~dp0..\..\dashboard-ejecutivo.html"
