@echo off
REM ============================================================
REM  Double-click this file to BUILD the static website.
REM  (No terminal typing needed.)
REM  Result goes into the "out" folder.
REM  Upload everything INSIDE "out" to your host (e.g. public_html).
REM ============================================================

cd /d "%~dp0"

echo Installing dependencies (first run only, may take a few minutes)...
call npm install
if errorlevel 1 (
  echo.
  echo npm install failed. Is Node.js installed? Get it at https://nodejs.org
  pause
  exit /b 1
)

echo.
echo Building the static site...
call npm run build
if errorlevel 1 (
  echo.
  echo Build failed. Copy the red error text above and send it for help.
  pause
  exit /b 1
)

echo.
echo ============================================================
echo  DONE. Your static website is in the "out" folder.
echo  Upload everything INSIDE "out" to your host (public_html).
echo ============================================================
pause
