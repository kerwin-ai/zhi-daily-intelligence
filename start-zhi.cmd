@echo off
setlocal
cd /d "%~dp0"

set "BUNDLED_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"

echo.
echo Starting Zhi Daily Intelligence...
echo.
echo When you see "running at http://localhost:4141", open:
echo http://localhost:4141
echo.
echo Demo login:
echo kerwin@example.com
echo ZhiDemo!2026
echo.
echo Keep this window open while using the app.
echo.

if exist "%BUNDLED_NODE%" (
  "%BUNDLED_NODE%" src/server.js
) else (
  node src/server.js
)

pause
