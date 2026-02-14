@echo off
echo Starting LAVANDA Backend Services...
echo.

echo Starting Employee Service on port 8083...
start "Employee Service" cmd /c "D:\lavanda\start-employee.bat"
timeout /t 5 /nobreak >nul

echo Starting Order Service on port 8081...
start "Order Service" cmd /c "D:\lavanda\start-order.bat"
timeout /t 5 /nobreak >nul

echo Starting Inventory Service on port 8082...
start "Inventory Service" cmd /c "D:\lavanda\start-inventory.bat"
timeout /t 5 /nobreak >nul

echo.
echo All services are starting...
echo Employee Service: http://localhost:8083/employee-service
echo Order Service: http://localhost:8081/order-service
echo Inventory Service: http://localhost:8082/inventory-service
echo.
pause

