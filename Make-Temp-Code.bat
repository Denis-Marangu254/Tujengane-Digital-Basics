@echo off
setlocal
cd /d "%~dp0"
title Tujengane - make a temporary access code

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js is not installed. Install the LTS version from https://nodejs.org and try again.
  pause
  exit /b 1
)
if not exist ".env.local" (
  echo.
  echo  Run Run-Tujengane-Local.bat once first. It saves the secret key this needs.
  pause
  exit /b 1
)

echo.
echo  Which course?
echo    1 = Analyst Pro          2 = Computer Literacy
echo    3 = Web Development      4 = Database Fundamentals
echo    5 = Excel Skills         6 = Computer Proficiency
set /p CHOICE= Type 1 to 6 and press Enter: 
if "%CHOICE%"=="1" set COURSE=analyst
if "%CHOICE%"=="2" set COURSE=literacy
if "%CHOICE%"=="3" set COURSE=webdev
if "%CHOICE%"=="4" set COURSE=database
if "%CHOICE%"=="5" set COURSE=excelskills
if "%CHOICE%"=="6" set COURSE=proficiency
if not defined COURSE (
  echo  Please type a number from 1 to 6.
  pause
  exit /b 1
)
set /p HOURS= How many hours should the code last? [3]: 
if not defined HOURS set HOURS=3

node tools\make-temp-code.js %COURSE% %HOURS%
pause
