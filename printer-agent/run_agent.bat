@echo off
title Smart Campus Printing - Autonomous Desktop Agent
echo =========================================================
echo   Starting Autonomous Print Agent (Zero Clicks)
echo =========================================================
cd /d "%~dp0"
..\backend\.venv\Scripts\python.exe agent.py
pause
