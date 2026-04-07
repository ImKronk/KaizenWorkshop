@echo off
echo ========================================
echo   Kaizen Workshop - Starting...
echo ========================================
echo.

:: Start Vite dev server in background
start "Vite Dev Server" cmd /c "npm run dev -- --host --port 5173"

:: Wait for Vite to be ready
echo Waiting for dev server to start...
timeout /t 3 /nobreak >nul

:: Start ngrok tunnel
echo Starting ngrok tunnel on port 5173...
echo.
echo Share the ngrok URL with your team!
echo Press Ctrl+C to stop.
echo.
npx ngrok http 5173
