# LAVANDA ERP — Документация системы

> ERP-система для управления флористическим бизнесом  
> **Версия:** 0.0.1-SNAPSHOT  
> **Организация:** com.omstu (Омский государственный технический университет)  
> **Дата обновления:** Февраль 2026

---

## Оглавление

1. [Обзор системы](#1-обзор-системы)
2. [Архитектура](#2-архитектура)
3. [Технологический стек](#3-технологический-стек)
4. [Микросервисы](#4-микросервисы)
5. [Инфраструктура](#5-инфраструктура)
6. [Авторизация и роли](#6-авторизация-и-роли)
7. [Фронтенд](#7-фронтенд)
8. [ML-модели и прогнозирование](#8-ml-модели-и-прогнозирование)
9. [Базы данных](#9-базы-данных)
10. [API-эндпоинты](#10-api-эндпоинты)
11. [Запуск и развёртывание](#11-запуск-и-развёртывание)
12. [Структура проекта](#12-структура-проекта)

---

## 1. Обзор системы

**LAVANDA** — полнофункциональная ERP-система, разработанная для автоматизации бизнес-процессов флористического предприятия. Система построена на микросервисной архитектуре и включает:

- **Управление заказами** — создание, отслеживание, статусы заказов
- **Управление складом** — учёт сырья, товаров, категорий, остатков
- **Управление сотрудниками** — кадровый учёт, роли, данные сотрудников
- **Система скидок** — автоматическое и ручное управление скидками с ML-поддержкой
- **Конструктор букетов** — визуальный конструктор с шаблонами
- **Календарь свежести** — отслеживание сроков годности цветов
- **Точка продаж (POS)** — кассовый модуль
- **Финансовая аналитика** — отчёты, графики, KPI
- **Прогнозирование спроса** — ML-модели для прогнозирования заказов и выручки
- **ML-оптимизация скидок** — LightGBM-модель для оптимального ценообразования
- **JWT-авторизация** — ролевая модель доступа (ADMIN, MANAGER, CASHIER)

---

## 2. Архитектура

Система использует **микросервисную архитектуру** с раздельными базами данных (Database-per-Service pattern).

```
┌─────────────────────────────────────────────────────┐
│                   Frontend (Next.js)                │
│                   localhost:3000                     │
└───────────┬──────┬──────┬──────┬──────┬──────┬──────┘
            │      │      │      │      │      │
   ┌────────▼──┐ ┌─▼────┐ ┌▼─────┐ ┌───▼──┐ ┌─▼────┐ ┌──▼───┐
   │  Order    │ │Invent│ │Employ│ │Disco-│ │Bouqu-│ │ Auth │
   │  Service  │ │ory   │ │ee    │ │unt   │ │et    │ │Servi-│
   │  :8081    │ │:8082 │ │:8083 │ │:8084 │ │:8085 │ │ce    │
   └─────┬─────┘ └──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘ │:8086 │
         │          │        │        │        │     └──┬───┘
   ┌─────▼──────────▼────────▼────────▼────────▼────────▼───┐
   │              PostgreSQL 15 (localhost:5433)             │
   │  lavanda_orders | lavanda_inventory | lavanda_finance   │
   │  lavanda_employees | lavanda_discounts | lavanda_bouquet│
   │  lavanda_auth                                          │
   └────────────────────────────────────────────────────────┘

   ┌──────────────┐    ┌───────────┐    ┌──────────┐
   │  Forecast    │    │   Redis   │    │ pgAdmin  │
   │  Service     │    │   :6379   │    │  :5050   │
   │  (Python)    │    └───────────┘    └──────────┘
   │  :8090       │
   └──────────────┘
```

### Принципы архитектуры

- **Database per Service** — каждый микросервис имеет свою базу данных
- **REST API** — взаимодействие между сервисами через HTTP REST
- **Stateless** — серверы не хранят состояние сессий (JWT-токены)
- **Liquibase** — управление миграциями БД
- **Docker Compose** — оркестрация инфраструктурных сервисов

---

## 3. Технологический стек

### Backend (Java)

| Технология | Версия | Назначение |
|---|---|---|
| Java | 21 | Основной язык |
| Spring Boot | 3.5.5 | Фреймворк |
| Spring Cloud | 2025.0.0 | Облачные паттерны |
| Spring Security | 6.x | Безопасность |
| Spring Data JPA | 3.x | Работа с БД |
| Hibernate | 6.x | ORM |
| Liquibase | 4.27.0 | Миграции БД |
| Lombok | 1.18.32 | Генерация кода |
| JJWT | 0.12.6 | JWT-токены |
| SpringDoc OpenAPI | 2.8.0 | Swagger / API Docs |
| PostgreSQL Driver | 42.6.0 | Драйвер БД |
| Maven | 3.x | Системa сборки |

### Backend (Python)

| Технология | Версия | Назначение |
|---|---|---|
| Python | 3.11+ | ML-сервис |
| FastAPI | 0.115.0 | REST API |
| Uvicorn | 0.30.6 | ASGI-сервер |
| LightGBM | ≥4.0.0 | ML-модель скидок |
| statsmodels | ≥0.14.0 | Holt-Winters прогнозирование |
| scikit-learn | 1.5.1 | Метрики, препроцессинг |
| pandas | 2.2.2 | Обработка данных |
| numpy | 1.26.4 | Вычисления |
| httpx | 0.27.2 | HTTP-клиент |

### Frontend

| Технология | Версия | Назначение |
|---|---|---|
| Next.js | 14.2.16 | React-фреймворк |
| React | ^18 | UI-библиотека |
| TypeScript | ^5 | Типизация |
| Tailwind CSS | ^4.1.9 | Стилизация |
| Radix UI | * | 20+ компонентов (Dialog, Dropdown, Tabs и др.) |
| react-hook-form | ^7.60.0 | Формы |
| Zod | 3.25.67 | Валидация |
| Recharts | * | Графики |
| date-fns | 4.1.0 | Работа с датами |
| Sonner | ^1.7.4 | Уведомления |
| next-themes | ^0.4.6 | Тёмная/светлая тема |

### Инфраструктура

| Технология | Версия | Назначение |
|---|---|---|
| PostgreSQL | 15-alpine | Основная СУБД |
| Redis | 7-alpine | Кэширование |
| Docker Compose | 3.8 | Оркестрация |
| pgAdmin 4 | latest | Администрирование БД |

---

## 4. Микросервисы

### 4.1 Order Service (Сервис заказов)

| Параметр | Значение |
|---|---|
| Порт | 8081 |
| Context Path | `/order-service` |
| База данных | `lavanda_orders` |

**Контроллеры:**
- `OrderController` — CRUD заказов, управление статусами
- `ForecastController` — получение данных для прогнозирования

### 4.2 Inventory Service (Сервис склада)

| Параметр | Значение |
|---|---|
| Порт | 8082 |
| Context Path | `/inventory-service` |
| База данных | `lavanda_inventory` |

**Контроллеры:**
- `ProductController` — управление товарами
- `FloristicProductController` — специализированные флористические товары
- `CategoryController` — категории товаров
- `BouquetController` — букеты на складе
- `BouquetTemplateController` — шаблоны букетов
- `FreshnessCalendarController` — календарь свежести цветов
- `AnalyticsController` — аналитика по складу

### 4.3 Employee Service (Сервис сотрудников)

| Параметр | Значение |
|---|---|
| Порт | 8083 |
| Context Path | `/employee-service` |
| База данных | `lavanda_employees` |

**Контроллеры:**
- `EmployeeController` — CRUD сотрудников, должности, контакты

### 4.4 Discount Service (Сервис скидок)

| Параметр | Значение |
|---|---|
| Порт | 8084 |
| Context Path | `/discount-service` |
| База данных | `lavanda_discounts` |

**Контроллеры:**
- `DiscountController` — управление скидками, правила, применение

### 4.5 Bouquet Service (Сервис букетов)

| Параметр | Значение |
|---|---|
| Порт | 8085 |
| Context Path | `/bouquet-service` |
| База данных | `lavanda_bouquet` |

**Контроллеры:**
- `BouquetController` — CRUD букетов
- `BouquetCategoryController` — категории букетов
- `BouquetTemplateController` — шаблоны/конструктор

### 4.6 Auth Service (Сервис авторизации)

| Параметр | Значение |
|---|---|
| Порт | 8086 |
| Context Path | `/auth-service` |
| База данных | `lavanda_auth` |
| JWT Access Token TTL | 24 часа |
| JWT Refresh Token TTL | 7 дней |
| Алгоритм | HMAC-SHA512 |
| Swagger | `http://localhost:8086/auth-service/swagger-ui.html` |

**Контроллеры:**
- `AuthController` — аутентификация, регистрация, обновление токенов, смена пароля

**Компоненты безопасности:**
- `JwtTokenProvider` — генерация и валидация JWT-токенов
- `JwtAuthenticationFilter` — фильтр авторизации (OncePerRequestFilter)
- `CustomUserDetailsService` — загрузка пользователей из БД
- `SecurityConfig` — конфигурация Spring Security (CORS, stateless sessions)
- `DataInitializer` — инициализация паролей BCrypt при старте

### 4.7 Forecast Service (Сервис прогнозирования)

| Параметр | Значение |
|---|---|
| Порт | 8090 |
| Язык | Python 3.11+ |
| Фреймворк | FastAPI |
| Docker | Да (Dockerfile) |

**Два ML-модуля:**

1. **Прогнозирование спроса** (Holt-Winters / Exponential Smoothing)
   - Прогноз количества заказов
   - Прогноз выручки
   - Прогноз спроса по продуктам

2. **Оптимизация скидок** (LightGBM)
   - Предсказание оптимальной скидки
   - Квантильная регрессия для доверительных интервалов
   - Пакетная обработка
   - Переобучение на новых данных

---

## 5. Инфраструктура

### Docker Compose

Файл `docker-compose.yml` запускает инфраструктурные сервисы:

| Сервис | Образ | Внешний порт | Назначение |
|---|---|---|---|
| postgres | `postgres:15-alpine` | 5433 | Основная БД |
| redis | `redis:7-alpine` | 6379 | Кэш |
| pgadmin | `dpage/pgadmin4:latest` | 5050 | Веб-интерфейс БД |
| forecast-service | Dockerfile | 8090 | ML-прогнозирование |

**Сеть:** `lavanda-network` (bridge)  
**Volumes:** `postgres_data`, `redis_data`, `pgadmin_data`

### Запуск инфраструктуры

```bash
docker-compose up -d
```

### Подключение к БД

| Параметр | Значение |
|---|---|
| Host | localhost |
| Port | 5433 |
| User | lavanda_user |
| Password | lavanda_password |

---

## 6. Авторизация и роли

### JWT-аутентификация

Система использует JWT (JSON Web Token) для аутентификации с двумя типами токенов:

- **Access Token** — срок жизни 24 часа, используется для доступа к API
- **Refresh Token** — срок жизни 7 дней, хранится в БД, используется для обновления access token

### Роли

| Роль | Описание | Доступные разделы |
|---|---|---|
| **ADMIN** | Администратор системы | Все разделы |
| **MANAGER** | Менеджер / флорист | Всё, кроме Финансов и Настроек |
| **CASHIER** | Кассир | Главная, Заказы, Касса |

### Матрица доступа

| Страница | ADMIN | MANAGER | CASHIER |
|---|---|---|---|
| Главная (`/`) | ✅ | ✅ | ✅ |
| Букеты/Товары (`/products`) | ✅ | ✅ | ❌ |
| Склад (`/inventory`) | ✅ | ✅ | ❌ |
| Заказы (`/orders`) | ✅ | ✅ | ✅ |
| Сотрудники (`/employees`) | ✅ | ✅ | ❌ |
| Финансы (`/finance`) | ✅ | ❌ | ❌ |
| Скидки (`/discounts`) | ✅ | ✅ | ❌ |
| Конструктор букетов (`/bouquet-builder`) | ✅ | ✅ | ❌ |
| Календарь свежести (`/freshness`) | ✅ | ✅ | ❌ |
| Касса (`/pos`) | ✅ | ✅ | ✅ |
| Аналитика (`/analytics`) | ✅ | ✅ | ❌ |
| Прогнозирование (`/forecast`) | ✅ | ✅ | ❌ |
| Настройки (`/settings`) | ✅ | ❌ | ❌ |

### Тестовые учётные записи

| Логин | Пароль | Роль |
|---|---|---|
| admin | admin123 | ADMIN |
| manager | manager123 | MANAGER |
| cashier | cashier123 | CASHIER |

### API авторизации

| Метод | Эндпоинт | Описание |
|---|---|---|
| POST | `/auth-service/api/auth/login` | Вход в систему |
| POST | `/auth-service/api/auth/register` | Регистрация |
| POST | `/auth-service/api/auth/refresh` | Обновление токена |
| POST | `/auth-service/api/auth/logout` | Выход |
| GET | `/auth-service/api/auth/me` | Текущий пользователь |
| GET | `/auth-service/api/auth/validate` | Валидация токена |
| POST | `/auth-service/api/auth/change-password` | Смена пароля |
| GET | `/auth-service/api/auth/users` | Список пользователей |

---

## 7. Фронтенд

### Технологии

- **Next.js 14** — App Router, Server/Client Components
- **TypeScript** — строгая типизация
- **Tailwind CSS** — utility-first стилизация
- **Radix UI** — доступные (a11y) UI-примитивы
- **Recharts** — графики и диаграммы
- **react-hook-form + Zod** — формы с валидацией
- **next-themes** — поддержка тёмной темы

### Структура страниц

```
front_lavanda/app/
├── layout.tsx            # Корневой layout (AuthProvider, шрифты, тема)
├── page.tsx              # Главная (Dashboard)
├── login/page.tsx        # Страница входа
├── orders/page.tsx       # Управление заказами
├── inventory/page.tsx    # Управление складом
├── products/page.tsx     # Управление товарами/букетами
├── employees/page.tsx    # Управление сотрудниками
├── finance/page.tsx      # Финансовая аналитика
├── discounts/page.tsx    # Управление скидками
├── bouquet-builder/page.tsx  # Конструктор букетов
├── freshness/page.tsx    # Календарь свежести
├── pos/page.tsx          # Точка продаж (POS)
├── analytics/page.tsx    # Аналитика
├── forecast/page.tsx     # ML-прогнозирование
└── settings/page.tsx     # Настройки системы
```

### Компоненты

```
front_lavanda/components/
├── dashboard-header.tsx      # Заголовок
├── dashboard-sidebar.tsx     # Боковая навигация (с RBAC)
├── dashboard-stats.tsx       # Статистические карточки
├── inventory-overview.tsx    # Обзор склада
├── recent-orders.tsx         # Последние заказы
├── sales-chart.tsx           # Графики продаж
├── theme-provider.tsx        # Провайдер темы
├── protected-route.tsx       # Компонент защиты маршрутов
└── ui/                       # 30+ Radix UI компонентов
```

### Хуки

```
front_lavanda/hooks/
├── use-auth.tsx          # Авторизация (AuthProvider, useAuth)
├── use-bouquets.ts       # Работа с букетами
├── use-discounts.ts      # Работа со скидками
├── use-employees.ts      # Работа с сотрудниками
├── use-freshness.ts      # Календарь свежести
├── use-inventory.ts      # Работа со складом
├── use-mobile.ts         # Определение мобильного устройства
├── use-orders.ts         # Работа с заказами
└── use-toast.ts          # Уведомления
```

### API-клиенты

```
front_lavanda/lib/api/
├── auth.ts               # API авторизации (login, logout, refresh)
├── orders.ts             # API заказов
├── inventory.ts          # API склада
├── employees.ts          # API сотрудников
├── ...
```

### Proxy (Next.js Rewrites)

Фронтенд проксирует API-запросы через `next.config.mjs`:

| Frontend путь | Backend |
|---|---|
| `/api/orders/**` | `http://localhost:8081/order-service/**` |
| `/api/inventory/**` | `http://localhost:8082/inventory-service/**` |
| `/api/employees/**` | `http://localhost:8083/employee-service/**` |
| `/api/discounts/**` | `http://localhost:8084/discount-service/**` |
| `/api/bouquets/**` | `http://localhost:8085/bouquet-service/**` |
| `/api/auth/**` | `http://localhost:8086/auth-service/api/auth/**` |
| `/api/forecast/**` | `http://localhost:8090/api/forecast/**` |
| `/api/pricing/**` | `http://localhost:8090/api/pricing/**` |

---

## 8. ML-модели и прогнозирование

### 8.1 Прогнозирование спроса (Holt-Winters)

**Метод:** Экспоненциальное сглаживание (Holt-Winters / Triple Exponential Smoothing)

**Возможности:**
- Прогноз общего количества заказов на заданный период
- Прогноз выручки
- Прогноз спроса по отдельным продуктам
- Учёт сезонности (дневная, недельная)

**Данные:** Исторические заказы из Order Service (через HTTP)

### 8.2 ML-оптимизация скидок (LightGBM)

**Модель:** LightGBM с квантильной регрессией

**Задача:** Определение оптимальной скидки для скоропортящихся цветов с учётом:
- Текущей цены и категории товара
- Количества на складе
- Дней до истечения срока годности
- Дня недели и сезона
- Среднего спроса и объёма продаж

**Выход:**
- Оптимальная скидка (%)
- Доверительный интервал (нижняя/верхняя граница)
- Уровень уверенности модели

**Преимущества над правилами:**
- Адаптивность к изменению спроса
- Учёт множества факторов одновременно
- Персонализация для категорий товаров
- Доверительные интервалы для принятия решений

> Подробная документация: `ML_PRICING_DOCUMENTATION.md` и `ML_DISCOUNT_MODEL_DOCS.md`

---

## 9. Базы данных

Каждый микросервис использует отдельную базу данных PostgreSQL 15:

| База данных | Сервис | Описание |
|---|---|---|
| `lavanda_orders` | Order Service | Заказы, позиции, статусы |
| `lavanda_inventory` | Inventory Service | Товары, категории, остатки, свежесть |
| `lavanda_finance` | — | Финансовые данные |
| `lavanda_employees` | Employee Service | Сотрудники, должности |
| `lavanda_discounts` | Discount Service | Скидки, правила |
| `lavanda_bouquet` | Bouquet Service | Букеты, шаблоны, категории |
| `lavanda_auth` | Auth Service | Пользователи, refresh-токены |

### Миграции

Все миграции управляются через **Liquibase**. Файлы миграций хранятся в `src/main/resources/db/changelog/` каждого сервиса.

Формат: XML changelog (`db.changelog-master.xml` → отдельные changeLog-файлы)

---

## 10. API-эндпоинты

### Forecast Service (Python)

| Метод | Путь | Описание |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/api/forecast/orders` | Прогноз заказов |
| POST | `/api/forecast/revenue` | Прогноз выручки |
| POST | `/api/forecast/product` | Прогноз по продукту |
| GET | `/api/forecast/products` | Список продуктов с продажами |
| POST | `/api/pricing/predict` | Предсказание скидки |
| POST | `/api/pricing/predict-batch` | Пакетное предсказание |
| POST | `/api/pricing/retrain` | Переобучение модели |
| GET | `/api/pricing/model-info` | Информация о модели |

### Swagger документация

Каждый Java-сервис предоставляет Swagger UI:

| Сервис | URL |
|---|---|
| Order Service | `http://localhost:8081/order-service/swagger-ui.html` |
| Inventory Service | `http://localhost:8082/inventory-service/swagger-ui.html` |
| Employee Service | `http://localhost:8083/employee-service/swagger-ui.html` |
| Discount Service | `http://localhost:8084/discount-service/swagger-ui.html` |
| Bouquet Service | `http://localhost:8085/bouquet-service/swagger-ui.html` |
| Auth Service | `http://localhost:8086/auth-service/swagger-ui.html` |
| Forecast Service | `http://localhost:8090/docs` (FastAPI автодоки) |

---

## 11. Запуск и развёртывание

### Предварительные требования

- **Java 21** (JDK)
- **Node.js 18+** + **pnpm**
- **Docker** + **Docker Compose**
- **Python 3.11+** (для локальной разработки forecast-service)
- **Maven 3.x** (или используйте `mvnw`)

### Порядок запуска

#### 1. Инфраструктура

```bash
cd d:\lavanda
docker-compose up -d
```

Дождитесь готовности PostgreSQL (проверка: `docker exec lavanda-postgres pg_isready`).

#### 2. Backend-сервисы

**Вариант А — Все сразу:**
```bash
start-all-services.bat
```

**Вариант Б — По отдельности:**
```bash
start-employee.bat     # :8083
start-order.bat        # :8081
start-inventory.bat    # :8082
start-forecast.bat     # :8090 (через Docker)
# Остальные:
java -jar discount-service\target\discount-service-0.0.1-SNAPSHOT.jar   # :8084
java -jar bouquet-service\target\bouquet-service-0.0.1-SNAPSHOT.jar     # :8085
java -jar auth-service\target\auth-service-0.0.1-SNAPSHOT.jar           # :8086
```

#### 3. Frontend

```bash
cd front_lavanda
pnpm install
pnpm dev
```

Фронтенд будет доступен по адресу `http://localhost:3000`.

### Сборка

```bash
# Сборка всех Java-сервисов
mvnw.cmd package -DskipTests

# Сборка одного сервиса
cd auth-service
..\mvnw.cmd package -DskipTests
```

---

## 12. Структура проекта

```
lavanda/
├── docker-compose.yml            # Инфраструктура (Postgres, Redis, pgAdmin)
├── pom.xml                       # Родительский POM (multi-module Maven)
├── start-all-services.bat        # Запуск всех сервисов
├── SYSTEM_DOCUMENTATION.md       # Эта документация
├── ML_PRICING_DOCUMENTATION.md   # Документация ML-моделей ценообразования
├── ML_DISCOUNT_MODEL_DOCS.md     # Документация ML-модели скидок
│
├── order-service/                # Сервис заказов (Java, :8081)
│   ├── pom.xml
│   └── src/main/
│       ├── java/.../controller/  # OrderController, ForecastController
│       └── resources/            # application.yml, Liquibase
│
├── inventory-service/            # Сервис склада (Java, :8082)
│   ├── pom.xml
│   └── src/main/
│       ├── java/.../controller/  # ProductController, CategoryController и др.
│       └── resources/
│
├── employee-service/             # Сервис сотрудников (Java, :8083)
│   ├── pom.xml
│   └── src/main/
│
├── discount-service/             # Сервис скидок (Java, :8084)
│   ├── pom.xml
│   └── src/main/
│
├── bouquet-service/              # Сервис букетов (Java, :8085)
│   ├── pom.xml
│   └── src/main/
│
├── auth-service/                 # Сервис авторизации (Java, :8086)
│   ├── pom.xml
│   └── src/main/
│       ├── java/.../
│       │   ├── config/           # SecurityConfig, DataInitializer
│       │   ├── controller/       # AuthController
│       │   ├── dto/              # LoginRequest, AuthResponse и др.
│       │   ├── exception/        # GlobalExceptionHandler
│       │   ├── model/            # User, RefreshToken, Role
│       │   ├── repository/       # UserRepository, RefreshTokenRepository
│       │   ├── security/         # JwtTokenProvider, JwtAuthenticationFilter
│       │   └── service/          # AuthService
│       └── resources/
│           ├── application.yml
│           └── db/changelog/     # Liquibase миграции
│
├── forecast-service/             # ML-сервис прогнозирования (Python, :8090)
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py               # FastAPI endpoints
│   │   ├── forecast_engine.py    # Holt-Winters прогнозирование
│   │   ├── pricing_engine.py     # LightGBM модель скидок
│   │   ├── models.py             # Pydantic-модели прогнозов
│   │   └── pricing_models.py     # Pydantic-модели скидок
│   └── ml_models/                # Сохранённые модели
│
└── front_lavanda/                # Frontend (Next.js 14, :3000)
    ├── package.json
    ├── next.config.mjs           # Rewrites / proxy к backend
    ├── app/                      # Страницы (App Router)
    ├── components/               # UI-компоненты + sidebar + protected-route
    ├── hooks/                    # React-хуки (auth, orders, inventory и др.)
    ├── lib/api/                  # API-клиенты
    └── public/                   # Статические файлы
```

---

## Контакты

**Проект:** LAVANDA ERP  
**Организация:** Омский государственный технический университет (ОмГТУ)  
**Репозиторий:** com.omstu:lavanda
