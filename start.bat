@echo off
setlocal
cd /d "%~dp0"

set "PORT=8123"
set "PY=C:\Users\Administrator\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"
if not exist "%PY%" set "PY=python"

start "idle-mine-server" "%PY%" -m http.server %PORT% --bind 127.0.0.1
timeout /t 1 >nul
start "" "http://127.0.0.1:%PORT%/"

endlocal
