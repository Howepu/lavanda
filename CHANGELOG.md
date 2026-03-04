# LAVANDA ERP — Журнал изменений

## [2026-03-03] DevOps / Инфраструктура

### 12. Docker-контейнеризация всех микросервисов
- [x] Multi-stage Dockerfiles для 7 Java-сервисов (Maven → JRE Alpine)
- [x] Dockerfile для Next.js фронтенда (standalone output)
- [x] Параметризация всех application.yml (DB_HOST, KAFKA, REDIS, MINIO)
- [x] Параметризация gateway routes для Docker-сетей
- [x] Непривилегированный пользователь `lavanda` во всех контейнерах
- [x] JVM Container Support (`-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0`)
- [x] `.dockerignore` для оптимизации сборки
- [x] Полный `docker-compose.yml`: 7 Java-сервисов + frontend + forecast + infra + мониторинг
- [x] Docker healthchecks через `/actuator/health` для всех контейнеров
- [x] `depends_on` с `condition: service_healthy` для правильного порядка запуска

### 13. CI/CD Pipeline (GitHub Actions)
- [x] `.github/workflows/ci.yml` — полный CI/CD конвейер
- [x] Job `build-java`: сборка + тестирование всех Maven-модулей
- [x] Job `build-frontend`: lint + build Next.js (pnpm)
- [x] Job `build-forecast`: проверка Python-сервиса
- [x] Job `docker-build`: матричная сборка Docker-образов (только main)
- [x] Job `docker-compose-check`: валидация compose-файла
- [x] Service containers (PostgreSQL + Redis) для тестов
- [x] Кэширование: Maven, pnpm, Docker Buildx layers (GHA cache)

### 14. Мониторинг (Prometheus + Grafana)
- [x] `micrometer-registry-prometheus` добавлен во все 7 Java-сервисов
- [x] `spring-boot-starter-actuator` добавлен в inventory-service и bouquet-service
- [x] Actuator + Prometheus-endpoint сконфигурированы во всех application.yml
- [x] `monitoring/prometheus/prometheus.yml` — scrape-конфиг для 7 сервисов
- [x] Grafana provisioning: datasource (Prometheus), dashboard JSON
- [x] Дашборд «LAVANDA ERP — Microservices»: 10 панелей (JVM, HTTP, DB, CPU, GC, ошибки)
- [x] Prometheus в Docker (порт 9090) с 15-дневным retention
- [x] Grafana в Docker (порт 3001, admin/lavanda123) с автопровижонингом

## [2026-03-02] Улучшения для ВКР

### 1. Тестирование

#### order-service
- [x] Unit-тесты сервисного слоя (`OrderServiceImplTest`) — Mockito, 25+ тестов
- [x] Integration-тесты с Testcontainers (`OrderServiceIntegrationTest`) — PostgreSQL 15
- [x] Controller-тесты через MockMvc (`OrderControllerTest`) — 10 тестов

#### discount-service
- [x] Unit-тесты сервисного слоя (`DiscountServiceImplTest`) — Mockito, 20+ тестов
- [x] Integration-тесты с Testcontainers (`DiscountServiceIntegrationTest`) — 11 тестов
- [x] Controller-тесты через MockMvc (`DiscountControllerTest`) — 25+ тестов

### 2. Безопасность — JWT-авторизация

Для каждого сервиса добавлены:
- `JwtTokenProvider.java` — валидация JWT (тот же ключ, что в auth-service)
- `JwtAuthenticationFilter.java` — извлечение Bearer-токена, установка SecurityContext
- `SecurityConfig.java` — конфигурация Spring Security (STATELESS, CORS, Swagger/actuator открыты)
- Зависимости: `spring-boot-starter-security`, `jjwt-api/impl/jackson 0.12.6`
- Настройка `jwt.secret` в `application.yml`

Затронутые сервисы:
- [x] order-service (`com.omstu.lavanda.order.security`, `com.omstu.lavanda.order.config`)
- [x] discount-service (`com.omstu.lavanda.discount.security`, `com.omstu.lavanda.discount.config`)
- [x] employee-service (`com.omstu.lavanda.employee.security`, `com.omstu.lavanda.employee.config`)
- [x] inventory-service (`com.omstu.inventoryservice.security`, `com.omstu.inventoryservice.config`)
  - Существующий `WebConfig.java` — CORS удалён (перенесён в SecurityConfig)
- [x] bouquet-service (`com.omstu.bouquetservice.security`, `com.omstu.bouquetservice.config`)
  - Существующий `CorsConfig.java` — CORS удалён (перенесён в SecurityConfig)

Контроллерные тесты обновлены: добавлен `@AutoConfigureMockMvc(addFilters = false)`.

### 3. Миграции БД

- [x] Исправлен `ddl-auto: update → validate` в inventory-service
- [x] Исправлен `ddl-auto: update → validate` в bouquet-service
- Liquibase-миграции уже присутствуют во всех 6 сервисах (changeset-001..N + db.changelog-master.xml)

### Сводка созданных/изменённых файлов

**Новые файлы (тесты):**
- `order-service/src/test/.../service/impl/OrderServiceImplTest.java`
- `order-service/src/test/.../service/impl/OrderServiceIntegrationTest.java`
- `order-service/src/test/.../controller/OrderControllerTest.java`
- `discount-service/src/test/.../service/impl/DiscountServiceImplTest.java`
- `discount-service/src/test/.../service/impl/DiscountServiceIntegrationTest.java`
- `discount-service/src/test/.../controller/DiscountControllerTest.java`

**Новые файлы (безопасность) — по 3 на каждый из 5 сервисов:**
- `*/security/JwtTokenProvider.java` (5 файлов)
- `*/security/JwtAuthenticationFilter.java` (5 файлов)
- `*/config/SecurityConfig.java` (5 файлов)

**Изменённые файлы:**
- `order-service/pom.xml` — добавлены security + JWT зависимости
- `discount-service/pom.xml` — добавлены security + JWT зависимости
- `employee-service/pom.xml` — добавлены security + JWT зависимости
- `inventory-service/pom.xml` — добавлены security + JWT зависимости
- `bouquet-service/pom.xml` — добавлены security + JWT зависимости
- `order-service/.../application.yml` — добавлен jwt.secret
- `discount-service/.../application.yml` — добавлен jwt.secret
- `employee-service/.../application.yml` — добавлен jwt.secret
- `inventory-service/.../application.yml` — добавлен jwt.secret + ddl-auto: validate
- `bouquet-service/.../application.yml` — добавлен jwt.secret + ddl-auto: validate
- `inventory-service/.../config/WebConfig.java` — удалён CorsFilter (перенесён в SecurityConfig)
- `bouquet-service/.../config/CorsConfig.java` — удалён CorsFilter (перенесён в SecurityConfig)
