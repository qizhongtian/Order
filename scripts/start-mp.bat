@echo off
chcp 65001 >nul
title Family Menu - Local Dev Launcher

set "ROOT=%~dp0.."
pushd "%ROOT%"
set "PROJ=%ROOT%\apps\miniprogram\dist\build\mp-weixin"

echo ============================================
echo  Family Menu  -  local dev launcher
echo ============================================
echo.

echo [1/3] Checking API server on http://localhost:3000 ...
curl -s -m 3 http://localhost:3000/health >nul 2>&1
if not errorlevel 1 goto server_ok
echo       Starting API server in a new window ...
start "Family Menu API" cmd /k "pnpm dev:server"
echo       Waiting for server (max 60s) ...
set /a n=0
:wait_server
timeout /t 2 /nobreak >nul
curl -s -m 2 http://localhost:3000/health >nul 2>&1
if not errorlevel 1 goto server_ok
set /a n+=1
if %n% lss 30 goto wait_server
echo       [WARN] Server still not ready. Continuing anyway.
goto build_step
:server_ok
echo       Server OK.
:build_step

echo.
echo [2/3] Checking miniprogram build output ...
if exist "%PROJ%\app.json" goto build_ok
echo       Building mp-weixin ...
call pnpm build:mp
:build_ok
echo       Build OK: %PROJ%

echo.
echo [3/3] Opening WeChat DevTools ...
set "CLI="
set "PF86=%ProgramFiles(x86)%"
if not defined PF86 set "PF86=%ProgramFiles%"
for /f "delims=" %%d in ('dir /b /ad "%PF86%\Tencent" 2^>nul') do (
  if exist "%PF86%\Tencent\%%d\cli.bat" set "CLI=%PF86%\Tencent\%%d\cli.bat"
)

if not defined CLI goto manual
call "%CLI%" open --project "%PROJ%"
if not errorlevel 1 goto done
goto manual

:manual
echo.
echo   --------------------------------------------------
echo   DevTools is running. Import the project manually:
echo     %PROJ%
echo.
echo   NOTE: command-line open requires a real AppID.
echo         With "touristappid" please use Import Project
echo         and choose "Test account" / "No AppID".
echo.
echo   After import, check:
echo     Details - Local Settings - "Do not verify valid domain..."
echo   --------------------------------------------------

:done
echo.
echo Done. API base: http://localhost:3000/api/v1
popd
pause
