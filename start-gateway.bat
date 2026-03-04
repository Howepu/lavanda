@echo off
echo ========================================
echo   Starting LAVANDA API Gateway
echo ========================================
echo.

cd /d "%~dp0"
echo Starting Gateway Service on port 8080...
cd gateway-service
call ..\mvnw.cmd spring-boot:run -pl .
pause
