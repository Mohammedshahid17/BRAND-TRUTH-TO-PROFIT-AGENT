@echo off
echo ========================================================
echo   Brand Truth-to-Profit Agent - TRUSTHACKERS
echo ========================================================
echo.

:: Ensure Node.js and Python are in PATH for these terminals
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%LOCALAPPDATA%\Python\pythoncore-3.15-64;%LOCALAPPDATA%\Python\pythoncore-3.15-64\Scripts;%PATH%"

echo [1/2] Starting Python backend on http://localhost:8000 ...
start "Backend - FastAPI" cmd /k "cd /d ""%~dp0backend"" && python -m uvicorn main:app --reload --port 8000"

timeout /t 2 /nobreak >nul

echo [2/2] Starting React frontend on http://localhost:5173 ...
start "Frontend - Vite" cmd /k "cd /d ""%~dp0frontend"" && set ""PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"" && npm run dev"

echo.
echo Both servers are starting in separate windows:
echo - Backend API: http://localhost:8000
echo - Frontend UI: http://localhost:5173
echo.
echo Leave this window open or press any key to close it.
pause
