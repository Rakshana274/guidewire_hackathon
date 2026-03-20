@echo off
echo.
echo  GigShield — Starting up...
echo.

cd /d "%~dp0backend"
echo Installing backend...
call npm install --silent

cd /d "%~dp0frontend"
echo Installing frontend...
call npm install --silent

echo.
echo Starting backend on port 5000...
cd /d "%~dp0backend"
start "GigShield Backend" cmd /k "npm start"

timeout /t 3 /nobreak > nul

echo Starting frontend on port 3000...
cd /d "%~dp0frontend"
start "GigShield Frontend" cmd /k "npm start"

echo.
echo ========================================
echo   GigShield is starting!
echo   App   -^> http://localhost:3000
echo   API   -^> http://localhost:5000
echo.
echo   Worker: rajan@example.com / password123
echo   Admin:  admin@gigshield.in / admin123
echo ========================================
pause
