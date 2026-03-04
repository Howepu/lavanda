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
13. [Event-Driven Architecture (Apache Kafka)](#13-event-driven-architecture-apache-kafka)
14. [WebSocket — обновления в реальном времени](#14-websocket--обновления-в-реальном-времени)
15. [Файловое хранилище (MinIO)](#15-файловое-хранилище-minio)
16. [Аудит-логирование (Spring AOP)](#16-аудит-логирование-spring-aop)
17. [Серверное хранение настроек](#17-серверное-хранение-настроек)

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
| Spring Kafka | 3.x | Apache Kafka-интеграция |
| Spring WebSocket | 6.x | STOMP / SockJS |
| MinIO Java SDK | 8.5.7 | S3-совместимое хранилище |
| Spring AOP | 6.x | Аспектно-ориентированный аудит |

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
| @stomp/stompjs | 7.3.0 | STOMP WebSocket-клиент |
| sockjs-client | 1.6.1 | WebSocket polyfill |

### Инфраструктура

| Технология | Версия | Назначение |
|---|---|---|
| PostgreSQL | 15-alpine | Основная СУБД |
| Redis | 7-alpine | Кэширование |
| Apache Kafka | 3.8.0 (KRaft) | Брокер сообщений |
| MinIO | latest | S3-совместимое файловое хранилище |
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
| kafka | `apache/kafka:3.8.0` | 29092 | Брокер сообщений (KRaft) |
| minio | `minio/minio:latest` | 9000 / 9001 | Объектное хранилище / Console |
| pgadmin | `dpage/pgadmin4:latest` | 5050 | Веб-интерфейс БД |
| forecast-service | Dockerfile | 8090 | ML-прогнозирование |

**Сеть:** `lavanda-network` (bridge)  
**Volumes:** `postgres_data`, `redis_data`, `pgadmin_data`, `kafka_data`, `minio_data`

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
├── audit/page.tsx        # Журнал аудита (ADMIN)
└── settings/page.tsx     # Настройки системы
```

### Компоненты

```
front_lavanda/components/
├── dashboard-header.tsx      # Заголовок (с WebSocket-уведомлениями)
├── dashboard-sidebar.tsx     # Боковая навигация (с RBAC)
├── dashboard-stats.tsx       # Статистические карточки
├── image-upload.tsx          # Drag-and-drop загрузка изображений (MinIO)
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
├── use-file-upload.ts    # Загрузка файлов в MinIO
├── use-freshness.ts      # Календарь свежести
├── use-inventory.ts      # Работа со складом
├── use-mobile.ts         # Определение мобильного устройства
├── use-orders.ts         # Работа с заказами
├── use-toast.ts          # Уведомления
└── use-websocket.ts      # STOMP WebSocket (реал-тайм)
```

### API-клиенты

```
front_lavanda/lib/api/
├── auth.ts               # API авторизации (login, logout, refresh)
├── audit.ts              # API журнала аудита
├── orders.ts             # API заказов
├── inventory.ts          # API склада
├── employees.ts          # API сотрудников
├── settings.ts           # API серверных настроек
├── upload.ts             # API загрузки файлов (MinIO)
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
| `/api/settings/**` | `http://localhost:8081/api/settings/**` |
| `/api/audit/**` | `http://localhost:8081/api/audit/**` |
| `/api/upload/**` | `http://localhost:8082/api/upload/**` |
| `/api/notifications/**` | `http://localhost:8081/api/notifications/**` |
| `/ws/**` | `ws://localhost:8081/ws/**` |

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

## 13. Event-Driven Architecture (Apache Kafka)

Система использует **Apache Kafka** как брокер сообщений для асинхронного взаимодействия между микросервисами по паттерну **Event-Driven Architecture (EDA)**.

### Конфигурация Kafka (KRaft — без Zookeeper)

| Параметр | Значение |
|---|---|
| Image | `apache/kafka:3.8.0` |
| Mode | KRaft (встроенный контроллер, без Zookeeper) |
| External Port | 29092 |
| Internal Port | 9092 (внутри Docker-сети) |
| Cluster ID | `lavanda-kafka-cluster-001` |
| Partitions (default) | 3 |
| Replication Factor | 1 |

### Топология топиков

```
Kafka Cluster (KRaft mode)
│
├── lavanda.order.created          ← order-service
├── lavanda.order.status-changed   ← order-service
├── lavanda.order.cancelled        ← order-service
├── lavanda.order.assigned         ← order-service
│
├── lavanda.bouquet.assembled      ← bouquet-service
├── lavanda.bouquet.status-changed ← bouquet-service
│
├── lavanda.freshness.discount-applied ← inventory-service
├── lavanda.freshness.expired          ← inventory-service
└── lavanda.inventory.low-stock        ← inventory-service
```

### Подключённые сервисы

| Сервис | Consumer Group | Публикует | Подписан на |
|---|---|---|---|
| **order-service** | `order-service-group` | `order.created`, `order.status-changed`, `order.cancelled`, `order.assigned` | `bouquet.assembled`, `freshness.discount-applied` |
| **inventory-service** | `inventory-service-group` | `freshness.discount-applied`, `freshness.expired`, `inventory.low-stock` | `order.status-changed` |
| **bouquet-service** | `bouquet-service-group` | `bouquet.assembled`, `bouquet.status-changed` | `order.created`, `order.assigned` |
| **discount-service** | `discount-service-group` | — (подготовлена конфигурация) | — |

### Spring Kafka конфигурация (application.yml)

```yaml
spring:
  kafka:
    bootstrap-servers: ${KAFKA_BOOTSTRAP_SERVERS:localhost:29092}
    producer:
      key-serializer: org.apache.kafka.common.serialization.StringSerializer
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer
    consumer:
      group-id: <service>-group
      auto-offset-reset: earliest
      key-deserializer: org.apache.kafka.common.serialization.StringDeserializer
      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
      properties:
        spring.json.trusted.packages: "*"
```

### Ключевые классы

| Сервис | Класс | Назначение |
|---|---|---|
| order-service | `KafkaConfig` | NewTopic бины (3 партиции), константы топиков |
| order-service | `OrderEventPublisher` | `KafkaTemplate.send()` с ключом orderId |
| order-service | `OrderEventListener` | `@KafkaListener` на bouquet/freshness топики |
| order-service | `OrderEvent` | DTO события (Serializable) |
| inventory-service | `KafkaConfig` | NewTopic бины, константы |
| inventory-service | `InventoryEventPublisher` | Публикация freshness/low-stock событий |
| inventory-service | `InventoryEventListener` | `@KafkaListener` на order.status-changed |
| bouquet-service | `KafkaConfig` | NewTopic бины, константы |
| bouquet-service | `BouquetEventPublisher` | Публикация bouquet.assembled/status-changed |
| bouquet-service | `BouquetEventListener` | `@KafkaListener` на order.created/assigned |

### Преимущества Kafka над RabbitMQ

| Характеристика | Kafka |
|---|---|
| Хранение сообщений | Персистентный лог (configurable retention) |
| Пропускная способность | Высокая (100K+ msg/s) |
| Масштабирование | Горизонтальное (партиции) |
| Consumer Groups | Встроенная балансировка нагрузки |
| Replay | Возможность перечитать историю |
| Zookeeper | Не требуется (KRaft mode) |

---

## 14. WebSocket — обновления в реальном времени

Система поддерживает **WebSocket** (STOMP over SockJS) для push-уведомлений в реальном времени.

### Серверная часть (order-service)

| Компонент | Описание |
|---|---|
| `WebSocketConfig` | Конфигурация STOMP — endpoint `/ws`, broker `/topic`, app prefix `/app` |
| `NotificationService` | Сервис отправки сообщений через `SimpMessagingTemplate` |
| `SecurityConfig` | Разрешает `/ws/**` без аутентификации |

### Топики WebSocket

| Топик | Содержимое |
|---|---|
| `/topic/orders` | Создание/обновление/отмена заказов |
| `/topic/notifications` | Системные уведомления |
| `/topic/dashboard` | Обновление дашборда |

### Формат уведомления

```typescript
interface WsNotification {
  id: string               // UUID
  type: string             // ORDER_CREATED, STATUS_CHANGED, etc.
  title: string            // Заголовок
  message: string          // Текст
  severity: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS'
  entityType?: string      // ORDER, PRODUCT, etc.
  entityId?: string        // ID сущности
  timestamp: string        // ISO 8601
  read: boolean            // Прочитано ли
}
```

### Frontend-интеграция

| Файл | Назначение |
|---|---|
| `hooks/use-websocket.ts` | React-хук: подключение, подписка, реконнект (5 сек), heartbeat (10 сек) |
| `components/dashboard-header.tsx` | Индикатор подключения (WiFi), бейдж непрочитанных, список уведомлений |
| `next.config.mjs` | Rewrite `/ws/:path*` → gateway |

### Маршрутизация через Gateway

```
Frontend → /ws/** → Gateway (ws://localhost:8081) → order-service WebSocket
```

---

## 15. Файловое хранилище (MinIO)

**MinIO** — S3-совместимое объектное хранилище для изображений товаров и букетов.

### Конфигурация MinIO

| Параметр | Значение |
|---|---|
| Endpoint | http://localhost:9000 |
| Console | http://localhost:9001 |
| Access Key | lavanda_minio |
| Secret Key | lavanda_minio_secret |
| Bucket | lavanda-images |

### Серверная часть (inventory-service)

| Компонент | Описание |
|---|---|
| `MinioConfig` | Бин `MinioClient`, автосоздание bucket при старте |
| `FileStorageService` | `uploadFile()`, `getFileUrl()`, `deleteFile()`, `getFile()` |
| `FileUploadController` | REST-эндпоинты загрузки/скачивания/удаления |
| `FileUploadResponse` | DTO: objectName, url, originalFilename, contentType, size |

### API-эндпоинты

| Метод | Путь | Описание |
|---|---|---|
| `POST` | `/api/upload` | Загрузка одного файла (multipart) |
| `POST` | `/api/upload/batch` | Пакетная загрузка (до 10 файлов) |
| `GET` | `/api/upload/url?objectName=...` | Получение presigned URL (7 дней) |
| `GET` | `/api/upload/download?objectName=...` | Скачивание файла |
| `DELETE` | `/api/upload?objectName=...` | Удаление файла |

### Ограничения

| Параметр | Значение |
|---|---|
| Максимальный размер | 10 МБ |
| Допустимые типы | image/jpeg, image/png, image/webp, image/gif, image/svg+xml |
| Именование | UUID + оригинальное расширение |

### Интеграция с Product

- Поле `imageUrl` добавлено в `Product.java` / `ProductDto.java`
- Liquibase-миграция: `019-add-image-url-to-products.xml`

### Frontend-компоненты

| Файл | Назначение |
|---|---|
| `lib/api/upload.ts` | API-клиент: upload, uploadBatch, getFileUrl, deleteFile |
| `hooks/use-file-upload.ts` | React-хук с состояниями uploading/progress/error |
| `components/image-upload.tsx` | Drag-and-drop компонент с превью и удалением |

---

## 16. Аудит-логирование (Spring AOP)

Система ведёт **журнал аудита** всех значимых действий пользователей с использованием **Spring AOP** и аннотации `@Auditable`.

### Архитектура

```
@Auditable(action="CREATE", entityType="ORDER")
           │
           ▼
   AuditAspect (@Around)
           │
           ├── Извлекает username из SecurityContext
           ├── Извлекает IP из HttpServletRequest (X-Forwarded-For)
           ├── Извлекает entityId через рефлексию
           ├── Сериализует результат в JSON (≤5000 символов)
           │
           ▼
   AuditLogRepository.save(AuditLog)
```

### Аннотация @Auditable

```java
@Auditable(action = "CREATE", entityType = "ORDER")
public OrderDto createOrder(CreateOrderDto dto) { ... }
```

Поддерживаемые действия: `CREATE`, `UPDATE`, `DELETE`, `STATUS_CHANGE`  
Поддерживаемые типы сущностей: `ORDER`, `PRODUCT`, `DISCOUNT`, `EMPLOYEE`, `BOUQUET`, `SETTINGS`

### Аннотированные методы (order-service)

| Метод | Action | Entity Type |
|---|---|---|
| `createOrder()` | CREATE | ORDER |
| `updateOrderStatus()` | STATUS_CHANGE | ORDER |
| `cancelOrder()` | STATUS_CHANGE | ORDER |
| `assignFloristToOrder()` | UPDATE | ORDER |

### Таблица `audit_log`

| Столбец | Тип | Описание |
|---|---|---|
| id | BIGSERIAL PK | Уникальный идентификатор |
| entity_type | VARCHAR(50) | Тип сущности |
| entity_id | VARCHAR(255) | ID сущности |
| action | VARCHAR(50) | Тип действия |
| previous_value | TEXT | Предыдущее значение (JSON) |
| new_value | TEXT | Новое значение (JSON) |
| description | VARCHAR(500) | Описание |
| user_id | BIGINT | ID пользователя |
| username | VARCHAR(100) | Имя пользователя |
| ip_address | VARCHAR(45) | IP-адрес (IPv4/IPv6) |
| service_name | VARCHAR(50) | Имя сервиса |
| timestamp | TIMESTAMP | Время события |

**Индексы:** `idx_audit_entity`, `idx_audit_timestamp`, `idx_audit_user`, `idx_audit_action`

### API-эндпоинты аудита

| Метод | Путь | Описание |
|---|---|---|
| `GET` | `/api/audit` | Фильтрация + пагинация (entityType, action, username, from, to) |
| `GET` | `/api/audit/{id}` | Одна запись по ID |
| `GET` | `/api/audit/stats` | Статистика: total, byAction, byEntity |

### Frontend — страница аудита

Страница `/audit` (только `ADMIN`):
- Карточки статистики (общее количество, по типам действий)
- Панель фильтров: тип сущности, действие, пользователь
- Таблица записей с цветовой кодировкой действий
- Пагинация (серверная)
- Детальный просмотр записи (Dialog с JSON-данными)

---

## 17. Серверное хранение настроек

Настройки системы хранятся на **сервере в PostgreSQL** вместо `localStorage`. Это обеспечивает персистентность, аудируемость и единый источник конфигурации.

### Таблица `app_settings`

| Столбец | Тип | Описание |
|---|---|---|
| id | BIGSERIAL PK | Уникальный идентификатор |
| setting_key | VARCHAR(100), UNIQUE | Ключ настройки |
| setting_value | TEXT | Значение |
| category | VARCHAR(50) | Категория (general, notifications, security) |
| description | VARCHAR(255) | Описание настройки |
| value_type | VARCHAR(20) | Тип значения (string, boolean, number) |
| created_at | TIMESTAMP | Дата создания |
| updated_at | TIMESTAMP | Дата обновления |

### Настройки по умолчанию (Liquibase)

| Ключ | Значение | Категория |
|---|---|---|
| companyName | LAVANDA | general |
| companyPhone | +7 (3812) 21-80-91 | general |
| companyAddress | г. Омск, ул. Ленина, 1 | general |
| companyDescription | Доставка цветов в Омске | general |
| autoConfirmOrders | true | general |
| deliveryTime | 2 | general |
| lowStockNotifications | true | notifications |
| minStock | 5 | notifications |
| twoFactorAuth | false | security |
| autoBackup | true | security |
| actionLogging | true | security |

### API-эндпоинты настроек

| Метод | Путь | Описание |
|---|---|---|
| `GET` | `/api/settings` | Все настройки (key → value map) |
| `GET` | `/api/settings/grouped` | Сгруппированные по категории |
| `GET` | `/api/settings/category/{cat}` | Настройки одной категории |
| `GET` | `/api/settings/{key}` | Значение по ключу |
| `PUT` | `/api/settings/{key}` | Обновить одну настройку (@Auditable) |
| `PUT` | `/api/settings/batch` | Массовое обновление (@Auditable) |

### Frontend-интеграция

- **API-клиент:** `lib/api/settings.ts` — `getAllSettings()`, `updateBatchSettings()`
- **Страница:** `app/settings/page.tsx` — загрузка с сервера, сохранение через batch API
- **Fallback:** при недоступности сервера загружаются кешированные настройки из `localStorage`
- **Конвертация типов:** `parseServerSettings()` / `serializeSettings()` — boolean/number ↔ string

---

## Фича 12: Docker-контейнеризация всех микросервисов

### Обзор
Все микросервисы контейнеризированы с помощью multi-stage Dockerfiles. Каждый Java-сервис собирается из исходного кода внутри контейнера (Maven → JRE-образ).

### Dockerfiles

| Сервис | Dockerfile | Базовый образ (build) | Базовый образ (runtime) | Порт |
|---|---|---|---|---|
| **order-service** | `order-service/Dockerfile` | `maven:3.9-eclipse-temurin-21-alpine` | `eclipse-temurin:21-jre-alpine` | 8081 |
| **inventory-service** | `inventory-service/Dockerfile` | `maven:3.9-eclipse-temurin-21-alpine` | `eclipse-temurin:21-jre-alpine` | 8082 |
| **employee-service** | `employee-service/Dockerfile` | `maven:3.9-eclipse-temurin-21-alpine` | `eclipse-temurin:21-jre-alpine` | 8083 |
| **discount-service** | `discount-service/Dockerfile` | `maven:3.9-eclipse-temurin-21-alpine` | `eclipse-temurin:21-jre-alpine` | 8084 |
| **bouquet-service** | `bouquet-service/Dockerfile` | `maven:3.9-eclipse-temurin-21-alpine` | `eclipse-temurin:21-jre-alpine` | 8085 |
| **auth-service** | `auth-service/Dockerfile` | `maven:3.9-eclipse-temurin-21-alpine` | `eclipse-temurin:21-jre-alpine` | 8086 |
| **gateway-service** | `gateway-service/Dockerfile` | `maven:3.9-eclipse-temurin-21-alpine` | `eclipse-temurin:21-jre-alpine` | 8080 |
| **forecast-service** | `forecast-service/Dockerfile` | `python:3.11-slim` | (single-stage) | 8090 |
| **frontend** | `front_lavanda/Dockerfile` | `node:20-alpine` | `node:20-alpine` (standalone) | 3000 |

### Особенности Dockerfiles
- **Multi-stage build:** Первый этап — сборка Maven, второй — минимальный JRE-образ
- **Непривилегированный пользователь:** Все контейнеры запускаются в user `lavanda`
- **JVM-оптимизация:** `-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0`
- **Healthcheck:** Каждый контейнер проверяет `/actuator/health`
- **Docker context:** Корневая папка проекта (для multi-module Maven)

### Переменные окружения для Docker

| Переменная | Описание | Значение в Docker |
|---|---|---|
| `DB_HOST` | Хост PostgreSQL | `postgres` |
| `DB_PORT` | Порт PostgreSQL | `5432` (внутренний) |
| `DB_NAME` | Имя базы данных | Уникально для каждого сервиса |
| `KAFKA_BOOTSTRAP_SERVERS` | Адрес кластера Kafka | `kafka:9092` |
| `REDIS_HOST` | Хост Redis | `redis` |
| `MINIO_ENDPOINT` | URL MinIO | `http://minio:9000` |
| `JWT_SECRET` | Секрет JWT-токенов | Общий для всех сервисов |

### Запуск
```bash
# Поднять всю систему (инфра + сервисы + мониторинг)
docker compose up -d --build

# Только инфраструктура
docker compose up -d postgres kafka redis minio

# Только Java-сервисы (после инфраструктуры)
docker compose up -d auth-service order-service inventory-service employee-service discount-service bouquet-service gateway-service
```

---

## Фича 13: CI/CD Pipeline (GitHub Actions)

### Обзор
Автоматический конвейер сборки и тестирования при каждом push/PR в ветки `main` и `develop`.

### Файл: `.github/workflows/ci.yml`

### Этапы пайплайна

| Job | Описание | Триггер |
|---|---|---|
| **build-java** | Сборка и тестирование всех Java-сервисов (Maven) | push/PR |
| **build-frontend** | Lint + Build фронтенда (pnpm) | push/PR |
| **build-forecast** | Проверка Python-сервиса | push/PR |
| **docker-build** | Сборка Docker-образов (matrix strategy) | только `main` |
| **docker-compose-check** | Валидация `docker-compose.yml` | push/PR |

### Service Containers (для тестирования)
- **PostgreSQL 15** — для интеграционных тестов с Liquibase-миграциями
- **Redis 7** — для тестов кэширования и rate-limiting

### Кэширование
- **Maven:** автоматическое кэширование `~/.m2/repository`
- **pnpm:** кэширование `node_modules` через `pnpm/action-setup`
- **Docker:** GitHub Actions Cache (GHA) для слоёв Docker Buildx

---

## Фича 14: Мониторинг (Prometheus + Grafana)

### Обзор
Централизованный мониторинг всех микросервисов через Prometheus (сбор метрик) и Grafana (визуализация).

### Архитектура мониторинга

```
┌──────────────────────────────────────────────────────────┐
│                     Grafana (:3001)                       │
│           ┌─── Dashboard «LAVANDA ERP» ───┐              │
│           │ JVM, HTTP, DB, CPU, GC, Errors │              │
│           └──────────┬────────────────────┘              │
│                      │ query                              │
│              ┌───────▼───────┐                            │
│              │  Prometheus   │                            │
│              │   (:9090)     │                            │
│              └───┬───┬───┬──┘                            │
│ scrape каждые 15с│   │   │                               │
│   ┌──────────────┘   │   └──────────────┐               │
│   ▼                  ▼                  ▼               │
│ gateway    order  inventory  employee  discount  ...    │
│ /actuator  /actuator/prometheus (Spring Boot Actuator)   │
└──────────────────────────────────────────────────────────┘
```

### Зависимости (добавлены во все POM-файлы)
```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-registry-prometheus</artifactId>
</dependency>
```

### Конфигурация Actuator (application.yml)
```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,prometheus
  metrics:
    tags:
      application: ${spring.application.name}
```

### Файлы мониторинга

| Файл | Назначение |
|---|---|
| `monitoring/prometheus/prometheus.yml` | Конфигурация Prometheus (scrape targets) |
| `monitoring/grafana/provisioning/datasources/datasource.yml` | Автонастройка Prometheus как источника данных |
| `monitoring/grafana/provisioning/dashboards/dashboard.yml` | Автозагрузка дашбордов |
| `monitoring/grafana/dashboards/lavanda-microservices.json` | Дашборд «LAVANDA ERP — Microservices» |

### Панели Grafana-дашборда

| Панель | Метрика |
|---|---|
| Статус сервисов (UP/DOWN) | `up` |
| JVM Heap Memory | `jvm_memory_used_bytes{area="heap"}` |
| JVM Non-Heap Memory | `jvm_memory_used_bytes{area="nonheap"}` |
| HTTP Request Rate | `rate(http_server_requests_seconds_count[1m])` |
| HTTP Response Time p95 | `histogram_quantile(0.95, ...)` |
| JVM Threads | `jvm_threads_live_threads` |
| GC Pause Duration | `rate(jvm_gc_pause_seconds_sum[1m])` |
| HikariCP Connections | `hikaricp_connections_active/idle/pending` |
| System CPU Usage | `process_cpu_usage`, `system_cpu_usage` |
| HTTP Error Rate (4xx+5xx) | `http_server_requests_seconds_count{status=~"4..\|5.."}` |

### Доступ

| Сервис | URL | Логин |
|---|---|---|
| **Grafana** | http://localhost:3001 | `admin` / `lavanda123` |
| **Prometheus** | http://localhost:9090 | (без авторизации) |
| **Actuator (пример)** | http://localhost:8081/order-service/actuator/prometheus | — |

### Docker Healthchecks
Все сервисные контейнеры имеют healthcheck через `/actuator/health`:
```yaml
healthcheck:
  test: ["CMD-SHELL", "wget -qO- http://localhost:PORT/CONTEXT/actuator/health || exit 1"]
  interval: 30s
  timeout: 10s
  retries: 3
  start_period: 40s
```

---

## Контакты

**Проект:** LAVANDA ERP  
**Организация:** Омский государственный технический университет (ОмГТУ)  
**Репозиторий:** com.omstu:lavanda
