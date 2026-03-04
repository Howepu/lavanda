# Архитектурные улучшения LAVANDA ERP

> **Дата**: 03.03.2026  
> **Версия**: 1.1.0  
> **Автор**: Architecture Team

---

## Содержание

1. [API Gateway (Spring Cloud Gateway)](#1-api-gateway)
2. [Redis-кэширование](#2-redis-кэширование)
3. [Устранение дублирования сущностей букетов](#3-устранение-дублирования-сущностей-букетов)
4. [Схема маршрутизации (до/после)](#4-схема-маршрутизации)
5. [Инструкции по запуску](#5-инструкции-по-запуску)
6. [Перечень изменённых файлов](#6-перечень-изменённых-файлов)

---

## 1. API Gateway

### Проблема

Фронтенд (Next.js) проксировал запросы через `rewrites` к **6 разным портам** (8081–8090). Это нестандартно для микросервисной архитектуры:

- Нет единой точки входа
- JWT-валидация дублируется в каждом сервисе (одинаковый `JwtTokenProvider` + `JwtAuthenticationFilter` скопированы во все сервисы)
- Нет централизованного Rate Limiting
- Отсутствует сквозное логирование запросов
- Фронтенд знает о внутренней топологии сервисов

### Решение

Создан новый модуль **`gateway-service`** на базе **Spring Cloud Gateway** (реактивный, WebFlux):

```
gateway-service/
├── pom.xml
└── src/main/
    ├── java/com/omstu/lavanda/gateway/
    │   ├── GatewayServiceApplication.java
    │   ├── config/
    │   │   └── RateLimiterConfig.java       # KeyResolver по IP-адресу
    │   └── filter/
    │       ├── JwtAuthenticationFilter.java  # Глобальная JWT-валидация
    │       └── RequestLoggingFilter.java     # Логирование всех запросов
    └── resources/
        └── application.yml                   # Маршруты, rate limits, CORS
```

### Компоненты

#### 1.1. Единая точка входа (порт 8080)

Все запросы от фронтенда идут через один URL `http://localhost:8080/api/**`.

Фронтенд (`next.config.mjs`) упрощён до **одного правила реврайта**:

```javascript
// БЫЛО: 28 правил реврайта на 6 разных портов
// СТАЛО: 1 правило
{
  source: '/api/:path*',
  destination: 'http://localhost:8080/api/:path*',
}
```

#### 1.2. Централизованная JWT-валидация

**`JwtAuthenticationFilter`** (GlobalFilter, order=-1):

- Проверяет JWT-токен на уровне Gateway **до** маршрутизации к сервису
- Пропускает публичные эндпоинты (`/api/auth/login`, `/api/auth/register`, `/api/auth/refresh`)
- При успешной валидации добавляет заголовки:
  - `X-User-Id` — ID пользователя
  - `X-User-Name` — имя пользователя
  - `X-User-Role` — роль (ADMIN/MANAGER/CASHIER)
- Возвращает 401 Unauthorized с JSON-ответом при невалидном/истёкшем токене
- Использует тот же JWT-секрет, что и auth-service

#### 1.3. Rate Limiting (Redis)

Каждый маршрут имеет настроенный Rate Limiter на основе `RedisRateLimiter`:

| Сервис | replenishRate | burstCapacity | Описание |
|--------|-------------|---------------|----------|
| auth-service | 20 req/s | 40 | Защита от brute-force |
| order-service | 50 req/s | 100 | Основной бизнес-поток |
| inventory-service | 50 req/s | 100 | Каталог товаров |
| employee-service | 30 req/s | 60 | Редкие операции |
| discount-service | 30 req/s | 60 | Редкие операции |
| bouquet-service | 50 req/s | 100 | Каталог букетов |
| forecast-service | 5 req/s | 10 | Тяжёлые ML-вычисления |
| reports | 10 req/s | 20 | Генерация отчётов |

Ключ Rate Limiter: **IP-адрес клиента** (`ipKeyResolver`).

#### 1.4. Логирование запросов

**`RequestLoggingFilter`** (GlobalFilter, order=1):

- Генерирует **Correlation ID** (8 символов) для трассировки
- Логирует на входе: метод, URI, IP, User-Agent, ID пользователя
- Логирует на выходе: HTTP-статус, время обработки (мс)
- Добавляет заголовок `X-Correlation-Id` в ответ
- Статусы 4xx/5xx логируются на уровне WARN

Пример лога:
```
[a3f2c1d8] ──▶ GET /api/products  | IP: 127.0.0.1 | User: 1 | UA: Mozilla/5.0
[a3f2c1d8] ◀── GET /api/products | Status: 200 | Duration: 45ms
```

### Таблица маршрутов Gateway

| Входящий путь | Целевой сервис | URI перезаписи |
|--------------|---------------|----------------|
| `/api/auth/**` | `localhost:8086` | `/auth-service/api/auth/**` |
| `/api/orders/**` | `localhost:8081` | `/order-service/api/orders/**` |
| `/api/reports/**` | `localhost:8081` | `/order-service/api/reports/**` |
| `/api/products/**` | `localhost:8082` | `/inventory-service/api/products/**` |
| `/api/categories/**` | `localhost:8082` | `/inventory-service/api/categories/**` |
| `/api/analytics/**` | `localhost:8082` | `/inventory-service/api/analytics/**` |
| `/api/floristic-products/**` | `localhost:8082` | `/inventory-service/api/floristic-products/**` |
| `/api/freshness/**` | `localhost:8082` | `/inventory-service/api/freshness/**` |
| `/api/employees/**` | `localhost:8083` | `/employee-service/api/employees/**` |
| `/api/discounts/**` | `localhost:8084` | `/discount-service/api/discounts/**` |
| `/api/bouquet-templates/**` | `localhost:8085` | `/bouquet-service/api/bouquet-templates/**` |
| `/api/bouquet-categories/**` | `localhost:8085` | `/bouquet-service/api/bouquet-categories/**` |
| `/api/bouquets/**` | `localhost:8085` | `/bouquet-service/api/bouquets/**` |
| `/api/forecast/**` | `localhost:8090` | `/api/forecast/**` (без реврайта) |

---

## 2. Redis-кэширование

### Проблема

Redis поднят в `docker-compose.yml` (порт 6379), но **ни один сервис его не использует**. Очевидные кандидаты для кэширования:

- Каталог букетов — редко меняется, часто запрашивается
- Категории товаров — почти статические данные
- Результаты ML-прогнозирования — тяжёлые вычисления
- Refresh-токены — частая проверка при обновлении сессий

### Решение

Добавлено Redis-кэширование в 3 сервиса:

### 2.1. bouquet-service

**Зависимости**: `spring-boot-starter-data-redis`, `spring-boot-starter-cache`

**Конфигурация**: `RedisCacheConfig.java` с `@EnableCaching`

| Кэш | TTL | Описание |
|------|-----|----------|
| `bouquet-templates` | 30 мин | Список всех шаблонов букетов |
| `bouquet-template-by-id` | 15 мин | Отдельный шаблон по ID |
| `bouquet-categories` | 1 час | Все категории букетов |
| `bouquet-categories-active` | 1 час | Активные категории |
| `bouquet-top-selling` | 10 мин | Топ продаваемых |
| `bouquet-top-rated` | 10 мин | Топ по рейтингу |

**Инвалидация кэша**: При создании/обновлении/удалении шаблона или категории все связанные кэши автоматически очищаются через `@CacheEvict` + `@Caching`.

Аннотированные методы:
- `BouquetTemplateService.getTemplateById()` — `@Cacheable`
- `BouquetTemplateService.getTopSelling()` — `@Cacheable`
- `BouquetTemplateService.getTopRated()` — `@Cacheable`
- `BouquetTemplateService.createTemplate()` — `@CacheEvict` (все кэши шаблонов)
- `BouquetTemplateService.updateTemplate()` — `@CacheEvict` (все кэши шаблонов)
- `BouquetTemplateService.deleteTemplate()` — `@CacheEvict` (все кэши шаблонов)
- `BouquetCategoryService.getAllCategories()` — `@Cacheable`
- `BouquetCategoryService.getActiveCategories()` — `@Cacheable`
- `BouquetCategoryService.createCategory()` — `@CacheEvict`
- `BouquetCategoryService.updateCategory()` — `@CacheEvict`
- `BouquetCategoryService.deleteCategory()` — `@CacheEvict`
- `BouquetCategoryService.toggleActive()` — `@CacheEvict`

### 2.2. inventory-service

**Конфигурация**: `RedisCacheConfig.java`

| Кэш | TTL | Описание |
|------|-----|----------|
| `categories` | 1 час | Список всех категорий товаров |
| `category-by-id` | 30 мин | Отдельная категория по ID |
| `products-by-category` | 10 мин | Товары по категории |
| `product-by-id` | 15 мин | Отдельный товар по ID |
| `floristic-products` | 10 мин | Флористические товары |

Аннотированные методы `CategoryService`:
- `getAllCategories()` — `@Cacheable("categories")`
- `getCategoryById(id)` — `@Cacheable("category-by-id")`
- `createCategory()` — `@CacheEvict`
- `updateCategory()` — `@CacheEvict`
- `deleteCategory()` — `@CacheEvict`

### 2.3. auth-service

**Конфигурация**: `RedisCacheConfig.java` + `RedisTemplate<String, String>`

| Кэш | TTL | Описание |
|------|-----|----------|
| `token-validation` | 5 мин | Кэш результатов валидации токенов |
| `user-by-username` | 10 мин | Кэш пользователей |
| `active-users` | 5 мин | Список активных пользователей |

`RedisTemplate` предназначен для:
- Хранения refresh-токенов с TTL (вместо постоянного хранения в PostgreSQL)
- Чёрного списка отозванных токенов (при logout)

### Сериализация

Все сервисы используют `GenericJackson2JsonRedisSerializer` для значений — данные хранятся в JSON, что удобно для отладки через `redis-cli`:

```bash
redis-cli GET "bouquet-service:bouquet-categories::SimpleKey []"
```

Ключи имеют общий префикс `{service-name}:` для изоляции кэшей разных сервисов.

---

## 3. Устранение дублирования сущностей букетов

### Проблема

Модели `Bouquet`, `BouquetTemplate`, `BouquetItem`, `BouquetTemplateItem` существуют **одновременно** в:

- `inventory-service` (упрощённая модель, БД: lavanda_inventory)
- `bouquet-service` (полная модель с категориями, ингредиентами, ценообразованием, БД: lavanda_bouquet)

Это нарушает принцип **Database-per-Service** и создаёт риск рассинхронизации:

| Поле | inventory-service | bouquet-service |
|------|------------------|----------------|
| Модель BouquetTemplate | 5 полей (id, name, description, basePrice, rating) | 18+ полей (+ category, costPrice, markup, complexity, season, ingredients...) |
| Связь с товарами | через FK на Product | через materialId (Long) |
| Категории | ❌ нет | ✅ BouquetCategory |
| Ингредиенты | ❌ нет | ✅ BouquetIngredient |
| Статус букета | ❌ нет | ✅ BouquetStatus (7 состояний) |
| Ценообразование | Только basePrice | costPrice + markup + auto-calculation |

### Решение

#### 3.1. Единый источник истины

**`bouquet-service`** (порт 8085) является **единственным авторитетным сервисом** для всех данных о букетах:

- Шаблоны букетов (BouquetTemplate)
- Категории букетов (BouquetCategory)
- Ингредиенты/рецептура (BouquetIngredient)
- Собранные букеты (Bouquet)
- Цены, рейтинги, статусы

#### 3.2. Deprecation в inventory-service

Все дублирующие классы в `inventory-service` помечены как `@Deprecated(since = "1.1.0", forRemoval = true)`:

**Модели:**
- `com.omstu.inventoryservice.model.Bouquet`
- `com.omstu.inventoryservice.model.BouquetItem`
- `com.omstu.inventoryservice.model.BouquetTemplate`
- `com.omstu.inventoryservice.model.BouquetTemplateItem`

**DTO:**
- `com.omstu.inventoryservice.dto.BouquetDto`
- `com.omstu.inventoryservice.dto.BouquetItemDto`
- `com.omstu.inventoryservice.dto.BouquetTemplateDto`
- `com.omstu.inventoryservice.dto.BouquetTemplateItemDto`

**Репозитории:**
- `com.omstu.inventoryservice.repository.BouquetRepository`
- `com.omstu.inventoryservice.repository.BouquetTemplateRepository`

**Mappers:**
- `com.omstu.inventoryservice.mapper.BouquetMapper`
- `com.omstu.inventoryservice.mapper.BouquetItemMapper`
- `com.omstu.inventoryservice.mapper.BouquetTemplateMapper`
- `com.omstu.inventoryservice.mapper.BouquetTemplateItemMapper`

**Сервисы:**
- `com.omstu.inventoryservice.service.BouquetService`
- `com.omstu.inventoryservice.service.BouquetTemplateService`

**Контроллеры:**
- `com.omstu.inventoryservice.controller.BouquetController`
- `com.omstu.inventoryservice.controller.BouquetTemplateController`

#### 3.3. Миграционный план

| Этап | Действие | Версия |
|------|---------|--------|
| 1 ✅ | Пометить все дублирующие классы `@Deprecated` | 1.1.0 |
| 2 | Перенаправить фронтенд на bouquet-service API через Gateway | 1.1.0 |
| 3 | Добавить межсервисный REST-клиент в inventory-service для обращения к bouquet-service (если нужны данные о букетах) | 1.2.0 |
| 4 | Удалить deprecated-классы из inventory-service | 2.0.0 |
| 5 | Удалить таблицы bouquet_templates/bouquets/bouquet_items/bouquet_template_items из lavanda_inventory | 2.0.0 |

---

## 4. Схема маршрутизации

### БЫЛО (до Gateway):

```
┌──────────────┐
│   Frontend   │  Next.js (порт 3000)
│  next.config │  28 правил rewrites
└──┬─┬─┬─┬─┬─┬┘
   │ │ │ │ │ │
   │ │ │ │ │ └─── :8086 auth-service
   │ │ │ │ └───── :8085 bouquet-service
   │ │ │ └─────── :8084 discount-service
   │ │ └───────── :8083 employee-service
   │ └─────────── :8082 inventory-service
   └───────────── :8081 order-service
                  :8090 forecast-service
```

### СТАЛО (с Gateway):

```
┌──────────────┐
│   Frontend   │  Next.js (порт 3000)
│  1 rewrite   │  /api/** → :8080
└──────┬───────┘
       │
       ▼
┌──────────────────────────────────────┐
│         API Gateway (:8080)          │
│                                      │
│  ┌─ JWT Validation (GlobalFilter)    │
│  ├─ Rate Limiting (Redis)            │
│  ├─ Request Logging + Correlation ID │
│  └─ CORS Configuration              │
└──┬───┬───┬───┬───┬───┬───┬──────────┘
   │   │   │   │   │   │   │
   ▼   ▼   ▼   ▼   ▼   ▼   ▼
 :8081 :8082 :8083 :8084 :8085 :8086 :8090
 order  inv  empl  disc  bouq  auth  forecast
```

---

## 5. Инструкции по запуску

### Предварительные требования

```bash
# 1. Запустить Docker (PostgreSQL + Redis)
docker-compose up -d

# 2. Проверить Redis
redis-cli ping  # → PONG
```

### Запуск Gateway

```bash
# Вариант 1: через bat-файл
start-gateway.bat

# Вариант 2: через Maven
cd gateway-service
mvn spring-boot:run

# Вариант 3: собрать JAR
cd gateway-service
mvn clean package -DskipTests
java -jar target/gateway-service-0.0.1-SNAPSHOT.jar
```

### Проверка Gateway

```bash
# Health check
curl http://localhost:8080/actuator/health

# Список маршрутов
curl http://localhost:8080/actuator/gateway/routes

# Тест JWT — без токена (должен вернуть 401)
curl http://localhost:8080/api/products

# Тест JWT — публичный эндпоинт (должен вернуть 200)
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### Полный порядок запуска

```bash
# 1. Инфраструктура
docker-compose up -d

# 2. API Gateway (ПЕРВЫМ!)
start-gateway.bat

# 3. Остальные сервисы (в любом порядке)
start-inventory.bat
start-order.bat
start-employee.bat
start-forecast.bat
start-frontend.bat
```

---

## 6. Перечень изменённых файлов

### Новые файлы

| Файл | Описание |
|------|----------|
| `gateway-service/pom.xml` | Maven-конфигурация Gateway |
| `gateway-service/src/.../GatewayServiceApplication.java` | Точка входа |
| `gateway-service/src/.../config/RateLimiterConfig.java` | KeyResolver по IP |
| `gateway-service/src/.../filter/JwtAuthenticationFilter.java` | JWT-валидация |
| `gateway-service/src/.../filter/RequestLoggingFilter.java` | Логирование запросов |
| `gateway-service/src/main/resources/application.yml` | Маршруты и настройки |
| `start-gateway.bat` | Скрипт запуска Gateway |
| `bouquet-service/src/.../config/RedisCacheConfig.java` | Redis-кэш для букетов |
| `inventory-service/src/.../config/RedisCacheConfig.java` | Redis-кэш для инвентаря |
| `auth-service/src/.../config/RedisCacheConfig.java` | Redis-кэш + RedisTemplate |
| `ARCHITECTURE_IMPROVEMENTS.md` | Этот документ |

### Изменённые файлы

| Файл | Изменение |
|------|----------|
| `pom.xml` (корень) | Добавлен модуль `gateway-service` |
| `front_lavanda/next.config.mjs` | Упрощён до 1 правила реврайта через Gateway |
| `docker-compose.yml` | Добавлена закомментированная конфигурация Gateway |
| `bouquet-service/pom.xml` | Добавлены `spring-boot-starter-data-redis`, `spring-boot-starter-cache` |
| `inventory-service/pom.xml` | Добавлены `spring-boot-starter-data-redis`, `spring-boot-starter-cache` |
| `auth-service/pom.xml` | Добавлены `spring-boot-starter-data-redis`, `spring-boot-starter-cache` |
| `bouquet-service/src/main/resources/application.yml` | Добавлена секция Redis |
| `inventory-service/src/main/resources/application.yml` | Добавлена секция Redis |
| `auth-service/src/main/resources/application.yml` | Добавлена секция Redis |
| `bouquet-service/.../BouquetTemplateService.java` | Добавлены `@Cacheable`, `@CacheEvict` |
| `bouquet-service/.../BouquetCategoryService.java` | Добавлены `@Cacheable`, `@CacheEvict` |
| `inventory-service/.../CategoryService.java` | Добавлены `@Cacheable`, `@CacheEvict` |

### Deprecated-файлы (inventory-service)

> Все помечены `@Deprecated(since = "1.1.0", forRemoval = true)`

| Файл | Замена |
|------|--------|
| `model/Bouquet.java` | `bouquet-service: model/Bouquet.java` |
| `model/BouquetItem.java` | `bouquet-service: model/BouquetItem.java` |
| `model/BouquetTemplate.java` | `bouquet-service: model/BouquetTemplate.java` |
| `model/BouquetTemplateItem.java` | `bouquet-service: model/BouquetIngredient.java` |
| `dto/BouquetDto.java` | `bouquet-service: dto/BouquetDto.java` |
| `dto/BouquetItemDto.java` | `bouquet-service: dto/BouquetItemDto.java` |
| `dto/BouquetTemplateDto.java` | `bouquet-service: dto/BouquetTemplateDto.java` |
| `dto/BouquetTemplateItemDto.java` | `bouquet-service: dto/BouquetIngredientDto.java` |
| `repository/BouquetRepository.java` | `bouquet-service: repository/BouquetRepository.java` |
| `repository/BouquetTemplateRepository.java` | `bouquet-service: repository/BouquetTemplateRepository.java` |
| `mapper/BouquetMapper.java` | `bouquet-service: mapper/BouquetMapper.java` |
| `mapper/BouquetItemMapper.java` | — |
| `mapper/BouquetTemplateMapper.java` | — |
| `mapper/BouquetTemplateItemMapper.java` | — |
| `service/BouquetService.java` | `bouquet-service: service/BouquetService.java` |
| `service/BouquetTemplateService.java` | `bouquet-service: service/BouquetTemplateService.java` |
| `controller/BouquetController.java` | `bouquet-service: controller/BouquetController.java` |
| `controller/BouquetTemplateController.java` | `bouquet-service: controller/BouquetTemplateController.java` |

---

## Приложение: Конфигурация портов

| Сервис | Порт | Назначение |
|--------|------|-----------|
| **API Gateway** | **8080** | **Единая точка входа (НОВОЕ)** |
| order-service | 8081 | Управление заказами |
| inventory-service | 8082 | Управление инвентарём и товарами |
| employee-service | 8083 | Управление сотрудниками |
| discount-service | 8084 | Управление скидками |
| bouquet-service | 8085 | Управление букетами (единственный источник истины) |
| auth-service | 8086 | Аутентификация и авторизация |
| forecast-service | 8090 | ML-прогнозирование (Python) |
| PostgreSQL | 5433 | База данных |
| Redis | 6379 | Кэширование + Rate Limiting |
| pgAdmin | 5050 | Управление БД (web-интерфейс) |
| Frontend | 3000 | Next.js фронтенд |
