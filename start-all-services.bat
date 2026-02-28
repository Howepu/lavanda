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

echo Starting Discount Service on port 8084...
start "Discount Service" cmd /k "java -jar D:\lavanda\discount-service\target\discount-service-0.0.1-SNAPSHOT.jar"
timeout /t 5 /nobreak >nul

echo Starting Bouquet Service on port 8085...
start "Bouquet Service" cmd /k "java -jar D:\lavanda\bouquet-service\target\bouquet-service-0.0.1-SNAPSHOT.jar"
timeout /t 5 /nobreak >nul

echo Starting Auth Service on port 8086...
start "Auth Service" cmd /k "java -jar D:\lavanda\auth-service\target\auth-service-0.0.1-SNAPSHOT.jar"
timeout /t 5 /nobreak >nul

echo.
echo All services are starting...
echo Employee Service:  http://localhost:8083/employee-service
echo Order Service:     http://localhost:8081/order-service
echo Inventory Service: http://localhost:8082/inventory-service
echo Discount Service:  http://localhost:8084/discount-service
echo Bouquet Service:   http://localhost:8085/bouquet-service
echo Auth Service:      http://localhost:8086/auth-service
echo.
pause

