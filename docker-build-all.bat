@echo off
chcp 65001 >nul
echo ═══════════════════════════════════════════════════════
echo   LAVANDA ERP — Полная сборка и запуск в Docker
echo ═══════════════════════════════════════════════════════
echo.

echo [1/3] Сборка всех Java-сервисов (Maven)...
call mvnw.cmd clean package -DskipTests -B -q
if %ERRORLEVEL% neq 0 (
    echo ОШИБКА: Maven-сборка не удалась!
    exit /b 1
)
echo ✓ Все JAR-файлы собраны

echo.
echo [2/3] Остановка старых контейнеров...
docker compose down --remove-orphans

echo.
echo [3/3] Сборка Docker-образов и запуск...
docker compose up -d --build

echo.
echo ═══════════════════════════════════════════════════════
echo   Готово! Сервисы запускаются...
echo ═══════════════════════════════════════════════════════
echo.
echo   Frontend:    http://localhost:3000
echo   Gateway:     http://localhost:8080
echo   Grafana:     http://localhost:3001  (admin / lavanda123)
echo   Prometheus:  http://localhost:9090
echo   pgAdmin:     http://localhost:5050
echo   MinIO:       http://localhost:9001
echo.
echo   Проверка статуса: docker compose ps
echo   Логи сервиса:     docker compose logs -f [service-name]
echo.
