@echo off
chcp 65001 >nul
echo ═══════════════════════════════════════════════════════════════
echo  LAVANDA ERP - E2E Testing with Playwright
echo ═══════════════════════════════════════════════════════════════
echo.

REM Check if docker-compose is running
echo [1/5] Checking infrastructure...
docker-compose ps >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Docker Compose not running! Starting infrastructure...
    docker-compose up -d
    timeout /t 10 /nobreak >nul
)

REM Navigate to frontend
cd front_lavanda

REM Check if playwright is installed
echo [2/5] Checking Playwright installation...
if not exist "node_modules\@playwright\test" (
    echo 📦 Installing Playwright...
    call npm install
    call npx playwright install
)

REM Run tests
echo [3/5] Running E2E tests...
echo.
call npm run test:e2e -- --reporter=list 2>&1 | tee ..\e2e-test-output.txt

REM Generate report
echo.
echo [4/5] Generating report...
if exist "playwright-report" (
    echo ✅ HTML Report generated: playwright-report/index.html
    call npm run test:e2e:report
) else (
    echo ⚠️  Report not generated
)

REM Summary
echo.
echo ═══════════════════════════════════════════════════════════════
echo  Test Summary
echo ═══════════════════════════════════════════════════════════════
cd ..
if exist "e2e-test-output.txt" (
    findstr /C:"passed" e2e-test-output.txt >nul && echo ✅ Tests Passed
    findstr /C:"failed" e2e-test-output.txt >nul && echo ❌ Tests Failed
    findstr /C:"skipped" e2e-test-output.txt >nul && echo ⚠️  Tests Skipped
)

echo.
echo 📊 View detailed report:
echo    cd front_lavanda
echo    npm run test:e2e:report
echo.
pause
