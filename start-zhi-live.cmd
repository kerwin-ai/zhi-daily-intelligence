@echo off
setlocal
cd /d "%~dp0"

set "DATA_MODE=live"
set "DATA_FILE=./data/live-app-data.json"
set "NODE_OPTIONS=--use-system-ca"
set "BUNDLED_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"

echo.
echo Starting Zhi Daily Intelligence in LIVE NEWS mode...
echo.
echo This mode fetches approved public RSS feeds.
echo Open http://localhost:4141 after the server starts.
echo Keep this window open while using the app.
echo.

if exist "%BUNDLED_NODE%" (
  "%BUNDLED_NODE%" src/server.js
) else (
  node src/server.js
)

pause
