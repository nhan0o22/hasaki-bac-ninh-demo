@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
set "HBN_NODE=node"
if exist "%~dp0runtime\node.exe" set "HBN_NODE=%~dp0runtime\node.exe"
"%HBN_NODE%" "%~dp0scripts\windows-launch.mjs" %*
set "HBN_EXIT=%ERRORLEVEL%"
if not "%HBN_EXIT%"=="0" (
  echo.
  echo Khong the khoi dong. Xem README.md de kiem tra Node.js, phu thuoc va cong chay.
  if not "%~1"=="--no-browser" pause
)
popd
exit /b %HBN_EXIT%
