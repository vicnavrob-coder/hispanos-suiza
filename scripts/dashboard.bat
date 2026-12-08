@echo off
rem Genera y abre el dashboard de HispanosEnSuiza (Windows)
cd /d "%~dp0.."
set PYTHONIOENCODING=utf-8
python scripts\generate-dashboard.py
start "" dashboard.html
