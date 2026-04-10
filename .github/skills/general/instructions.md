# LAVANDA — Project Overview & Conventions

## System Description

LAVANDA is a microservices-based ERP system for a floristry business, developed at Omsk State Technical University (ОмГТУ). It automates order management, inventory tracking, employee/HR, ML-powered discount optimization, demand forecasting, bouquet construction, freshness calendar, POS, and financial reporting.

## Architecture

- **Pattern:** Microservices with Database-per-Service
- **Communication:** Synchronous REST HTTP between services
- **Frontend proxying:** Next.js rewrites to avoid CORS

### Services

| Service            | Port | Database             | Context Path          | Language |
|--------------------|------|----------------------|-----------------------|----------|
| order-service      | 8081 | lavanda_orders       | /order-service        | Java 21  |
| inventory-service  | 8082 | lavanda_inventory    | /inventory-service    | Java 21  |
| employee-service   | 8083 | lavanda_employees    | /employee-service     | Java 21  |
| discount-service   | 8084 | lavanda_discounts    | /discount-service     | Java 21  |
| bouquet-service    | 8085 | lavanda_bouquet      | /bouquet-service      | Java 21  |
| auth-service       | 8086 | lavanda_auth         | /auth-service         | Java 21  |
| forecast-service   | 8090 | —                    | —                     | Python   |
| front_lavanda      | 3000 | —                    | —                     | TypeScript |

### Infrastructure

- **PostgreSQL 15** (port 5433) — single instance, 7 logical databases
- **Redis 7** (port 6379) — caching
- **pgAdmin 4** (port 5050) — DB admin UI

## Language & Locale

- **Code comments and Javadoc:** Written in **Russian**
- **Log messages:** Written in **Russian**
- **User-facing UI text:** Russian
- **Variable names, class names, method names, endpoints:** English

## Build & Run

- **Java services:** Maven multi-module. Build all with `mvnw.cmd package -DskipTests` from root.
- **Infrastructure:** `docker-compose up -d` (Postgres, Redis, pgAdmin, forecast-service)
- **Java services:** Run via `start-all-services.bat` (compatibility wrapper) or `docker-build-all.bat`
- **Frontend:** `cd front_lavanda && pnpm dev`

## General Conventions

- Use existing patterns in the codebase as the primary reference
- When creating a new feature, look at how similar features are already implemented
- Follow the existing naming conventions for each language/framework
- All new database schema changes must use Liquibase migrations
- REST APIs must include SpringDoc/OpenAPI annotations
