@echo off
setlocal
cd /d "%~dp0"

set "PORT=8124"
set "LAN_IP=192.168.1.179"
set "PY=C:\Users\Administrator\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"
if not exist "%PY%" set "PY=python"

start "idle-mine-lan" "%PY%" -m http.server %PORT% --bind 0.0.0.0
timeout /t 1 >nul

echo.
echo LAN preview: http://%LAN_IP%:%PORT%/
echo If your phone cannot open it, allow Python or TCP %PORT% in Windows Firewall.
echo.

start "" "http://%LAN_IP%:%PORT%/"

endlocal
