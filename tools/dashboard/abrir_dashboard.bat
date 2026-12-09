@echo off
rem Dashboard ejecutivo de HispanosEnSuiza: se genera en este PC con datos frescos y se abre.
title Dashboard HispanosEnSuiza
cd /d "%~dp0"
set PYTHONIOENCODING=utf-8
echo Recogiendo datos (unos 40 segundos)...
python generar_dashboard.py > "%TEMP%\dashboard_hispanos.log" 2>&1
if errorlevel 1 (
  echo Ha fallado la generacion. Detalle en %TEMP%\dashboard_hispanos.log
  pause
)
start "" "%~dp0..\..\dashboard-ejecutivo.html"
