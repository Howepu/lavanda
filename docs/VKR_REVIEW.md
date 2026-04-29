# Анализ продукта LAVANDA ERP для ВКР

Дата: 2026-04-20.
Тема ВКР: автоматизированная система для флористического бизнеса.
Документ — ревью текущего состояния продукта: что хорошо, что плохо, что обязательно доделать до защиты, что добавить опционально. Используется как опорная заметка, если чат потеряется.

---

## Что хорошо (сильные стороны защиты)

- **Полноценная микросервисная архитектура.** 9 сервисов (`auth`, `gateway`, `order`, `inventory`, `bouquet`, `discount`, `employee`, `forecast`, `front`) с раздельными БД, единый Gateway с JWT — это уровень промышленной системы, а не «CRUD-дипломчик». Для ВКР это сразу тянет на высокую оценку.
- **Серьёзная инфра.** Kafka + Transactional Outbox (`order-service`), Redis, MinIO, Grafana/Prometheus, Zipkin-tracing, WebSocket — все упомянутые в README компоненты действительно реализованы (видел конфиги и код).
- **Правильно смоделированный домен.** FEFO (`FloristicProductService`) с полным жизненным циклом партии: `PLAN / RESERVE / CONSUME / WRITE_OFF / RELEASE`, есть отдельная таблица резервов (`029-create-freshness-reservations-table.xml`) — это редко встречается в студенческих работах.
- **ML не «для галочки».** LightGBM с adaptive business floor, retrain по реальным закрытым партиям, отдельная документация `ML_PRICING_DOCUMENTATION.md`, `flower_id` исключён из признаков — видно понимание проблемы переобучения.
- **Liquibase-миграции нумерованы от 001 до 030**, есть документация в `docs/diagrams/` — эксперту будет что посмотреть.
- **Разделение POS / конструктор букетов / производственная доска / календарь свежести** — система отражает реальные роли флористического бизнеса.

---

## Что плохо (нужно править до защиты)

### Архитектурные и код-проблемы

- **Kafka-потребители без `ErrorHandlingDeserializer`** — одно битое сообщение блокировало весь топик, сервис лагал. Пофиксили 19.04.2026 в `inventory`, `bouquet`, `order`, `discount`: обернули key/value в `ErrorHandlingDeserializer` с делегатами. Но причина — отсутствие системного подхода к poison-pill.
- **Демо-данные «прибитыми» датами (`2026-02-23`, `2026-03-05` и т.п.)** — актуальность теперь держится на миграции `030-refresh-freshness-on-startup.xml` с `runAlways="true"`. Это костыль; правильнее — отдельный сидер под профиль `demo`.
- **Баг в FEFO-плане**: `remainingQuantityAfterAllocation` показывал общий недобор запроса вместо остатка партии (UI печатал «Остаток после: 0» для любой полностью покрытой позиции). Пофиксили в `FloristicProductService` (и в `getFefoAllocationPlan`, и в `buildAllocationDto`) — теперь считается `Math.max(0, batchAvailableQuantity - allocated)`. Говорит о том, что **юнит-тестов на FEFO нет или они слабые**.
- **Dockerfile без multi-stage сборки.** `COPY target/*.jar app.jar` — если Maven не собран, `docker compose up --build` деплоит старый код. На защите могут спросить про CI/CD — показать нечего.
- **Дубли ключей в `discount-service/application.yml`** (`management` объявлен дважды — IDE подсвечивает error). Мелочь, но снимает баллы за качество кода.
- **`spring.json.value.default.type: java.util.HashMap`** у всех consumer-ов — значит события передаются как `Map<String,Object>` без типизированных DTO. Хрупко: поле переименовали — consumer молча получил `null`.
- **Отсутствует DLT (Dead Letter Topic).** Сообщение, которое не десериализовалось, просто пропускается — без возможности разбора постфактум.

### Качество репозитория

- В корне много мусора: `hs_err_pid*.log`, `replay_pid*.log` (краши JVM!), `_rgr_*.txt`, `ргр*.docx`, `temp_products.json`, `temp_training.json`, `HashGen.java`, `_fix.py`, `_fix_rgr.py`, `build.log`. Всё в git — комиссия увидит и задаст вопросы.
- Пустая папка `front_lavanda/app/vkr/` — хвост незаконченной работы.
- `.env` в репозитории (проверить, не закоммичены ли секреты).

### Тесты и надёжность

- Не видно **ни e2e (Playwright)**, ни **integration-тестов с Testcontainers** на Kafka/Postgres, ни **contract-тестов** между сервисами. Для микросервисной системы это слабое место № 1.
- Healthcheck только `wget .../actuator/health` — нет разделения readiness vs liveness, нет `depends_on: service_healthy` в compose для зависимостей от Kafka/DB.

### UX и функционал

- **Нет сканера штрихкодов/QR** — при том что партии уже помечены `FC-CUR-...` (инфраструктура готова, интеграции нет).
- Отчёты, судя по всему, только CSV — **PDF/Excel для бухгалтерии нет**.
- **Клиент/CRM-контур отсутствует**: нет карточки покупателя, истории заказов клиента, программы лояльности, дисконтных карт. Для флористики, где 60–70% — повторные заказы, это заметный пробел.
- Уведомлений (SMS/email клиенту «букет готов», флористу «новое задание») — не видел.

---

## Что обязательно добавить перед защитой (high-impact)

1. **Юнит- и интеграционные тесты** хотя бы на:
   - FEFO (`FloristicProductService`): план/резерв/потребление/освобождение, пограничные случаи (0, больше доступного, истёкшие);
   - outbox publisher в `order-service`;
   - auth (`refresh`, `logout`, срок жизни токена);
   - ML pricing (регрессионный тест на «разумность» скидки).

   Testcontainers (Postgres + Kafka) — must have. Даже 20–30 тестов резко поднимут оценку.
2. **Playwright e2e-сценарии**: логин → продажа в POS → создание букета → FEFO-списание → отчёт. 3–4 сценария достаточно.
3. **Dead Letter Topic + UI разбора** (страница «необработанные события», replay кнопкой). Прямо просится после кейса с `SerializationException`.
4. **Multi-stage Dockerfile** (`maven:3.9-eclipse-temurin-21 → jre-alpine`) + GitHub Actions workflow `build-and-test.yml`. Папка `.github/` есть — грех не добавить.
5. **Сидер демо-данных как отдельный профиль `spring.profiles.active=demo`**, а не через `runAlways`-миграции. Это правильный архитектурный жест.
6. **Чистка репозитория**: добавить в `.gitignore` `hs_err_*.log`, `replay_*.log`, `*.docx`, `target/`, `node_modules/`, temp-файлы; удалить мусор из истории (`git rm`).
7. **OpenAPI-контракты**. У Spring Boot есть `springdoc-openapi` — если его включить, каждый сервис отдаёт swagger. В ВКР-записку вставить скриншоты — очень выигрышно.
8. **Страница «Клиенты» (CRM-лайт)**: телефон, имя, история заказов, LTV, любимые букеты, день рождения. Подключить к POS (быстрый поиск по телефону). Реальная бизнес-ценность и легко защищается.
9. **Уведомления**: один `notification-service` с шаблонами (email/SMS mock) и Kafka-консьюмером событий `OrderStatusChanged`, `ProductionTaskReady`. Даже mock-канал — плюс к архитектуре.
10. **Barcode/QR на кассе и приёмке**. На фронте — библиотека `@zxing/browser`; интеграция с `freshness_calendar.batchNumber` уже готова.
11. **Финансовые отчёты в PDF/Excel** (Apache POI/iText) + сводный дашборд с KPI: waste rate, service level, средний чек, conversion rate букетов.

---

## Статус must-have по Orders UI (актуализация на 2026-04-23)

- [x] **Единый центр статусов заказа/доставки** — добавлен на `front_lavanda/app/orders/page.tsx` (кликабельные статусы, сводные счётчики).
- [x] **Audit trail изменений заказа** — добавлен в деталях заказа через `auditApi` (`front_lavanda/lib/api/audit.ts`, `front_lavanda/app/orders/page.tsx`).
- [x] **Явный recovery UI для API-ошибок** — добавлены действия восстановления (повтор запроса, сброс фильтров, повторная авторизация) на странице заказов.
- [x] **Умные фильтры + сохранение + debounce** — реализованы пресеты фильтров, debounce-поиск и persistence фильтров в `localStorage`.
- [x] **Перформанс списков (пагинация + кэш + prefetch)** — реализован request-cache и prefetch соседних страниц в `front_lavanda/hooks/use-orders.ts`, плюс управление размером страницы на UI.
- [x] **Глубокая оптимизация UI (виртуализация/realtime)** — добавлены desktop-виртуализация строк таблицы для больших выборок, WebSocket live-sync по `/topic/orders` и fallback polling при отсутствии WS-соединения.

Проверка e2e: `front_lavanda/e2e/specs/03-orders/orders.spec.ts` проходит стабильно после обновления page object под Radix Select (`front_lavanda/e2e/pages/orders.page.ts`).

---

## Что можно добавить, если время есть (nice-to-have)

- **Прогрессивная программа лояльности** (бонусы % от чека, уровни) — отдельный модуль.
- **Мобильный интерфейс флориста** (PWA-страница `/production` уже почти пригодна, нужен responsive-аудит и offline-кэш).
- **Анализ сезонности и праздников** поверх прогноза спроса (8 марта, 14 февраля).
- **Supplier scoring**: автообновление рейтинга поставщика по отклонениям сроков/качества поступлений.
- **Оптимизация закупок**: вместо `safety buffer 20%` — EOQ или newsvendor-модель на основе прогноза. Красиво защищается.
- **Rate limiting и password policy** на `auth-service` (Bucket4j, min length + lockout).
- **i18n** (русский/английский) — банальный, но заметный штрих.
- **Скрипт бэкапа БД** и документированный сценарий восстановления.
- **Нагрузочный тест** (k6/JMeter): 100 RPS на POS + FEFO, график latency в записку.

---

## Что в пояснительной записке стоит усилить

- Диаграмма последовательности для **FEFO-резерв → производственное задание → потребление**.
- Диаграмма компонентов, где чётко показаны **Outbox и Kafka-топики** с контрактами событий.
- Глава «Расчёт экономического эффекта» уже есть в README — хорошо, но добавить в ВКР ссылку на конкретные демо-данные (партию, заказ), чтобы эксперт мог нажать и увидеть.
- Сравнение **до/после внедрения** (ручной учёт в Excel vs система) по хотя бы 3 KPI — усиливает защиту.

---

## Уже исправленные баги (чтобы не повторять на защите)

| Дата | Файл | Проблема | Фикс |
|---|---|---|---|
| 2026-04-19 | `application.yml` (inventory / bouquet / order / discount) | Kafka consumer падал на первом битом сообщении, зацикливался | Обёрнуто в `ErrorHandlingDeserializer` с делегатами |
| 2026-04-19 | `FloristicProductService.java` | `remainingQuantityAfterAllocation` в FEFO-плане считался как общий недобор запроса, в UI «Остаток после: 0» | Теперь `Math.max(0, batchAvailableQuantity - allocated)` в `getFefoAllocationPlan` и `buildAllocationDto` |
| 2026-04-19 | `030-refresh-freshness-on-startup.xml` (новая) | Демо-даты партий устаревали, миграция `025` отработала один раз | Новая миграция с `runAlways="true"`, пересчёт `delivery_date/expiry_date/freshness_status` относительно `CURRENT_DATE` при каждом старте `inventory-service` |
| 2026-04-20 | `discount-service/application.yml` | Дублирующийся корневой ключ `management` (YAML error) | Слит в одну секцию; endpoints exposure `*`, tracing, zipkin в общем блоке |
| 2026-04-20 | 7 x `Dockerfile` + `docker-compose.yml` | Нет multi-stage сборки: в образ копировался готовый `target/*.jar`, из-за чего легко деплоился устаревший код | Переписаны в multi-stage (`maven:3.9-eclipse-temurin-21 → eclipse-temurin:21-jre-alpine`), build context сервисов в compose переведён на корень репозитория |
| 2026-04-20 | `KafkaConsumerErrorConfig.java` (inventory / bouquet / order / discount) | Не было DLT: битое сообщение терялось молча после `ErrorHandlingDeserializer` | `DeadLetterPublishingRecoverer` → `<topic>.DLT`, `DefaultErrorHandler` без ретраев; ошибки теперь сохраняются для разбора |
| 2026-04-20 | `.gitignore` | В репо попадали `hs_err_pid*.log`, `replay_pid*.log`, `*.docx`, `temp_*.json`, `_fix*.py`, `_rgr_*.txt`, `HashGen.java`, build-логи, Playwright-артефакты | Добавлены соответствующие паттерны |
| 2026-04-20 | `FloristicProductServiceFefoTest.java` (новый) | Не было юнит-тестов на FEFO — фикс выше зафиксировать нечем | 5 тестов: корректный остаток партии при полном покрытии, частичная аллокация, shortage, фильтрация просроченных, валидация quantity |
| 2026-04-24 | `docker-compose.yml` | Полный запуск через Docker ломался при изменениях/переиспользовании volume: сервисные БД могли не существовать, часть env оставалась пустой, сервисы падали до миграций | Добавлен `postgres-init` (идемпотентное создание всех сервисных БД на каждом старте), сервисы переведены на ожидание `service_completed_successfully`, включены дефолты env и явный `SPRING_LIQUIBASE_ENABLED` для `notification-service` |
| 2026-04-24 | `034-add-eustoma-to-products.xml` (новая) | В шаблонах букетов (Весенний микс, Нежное облако) используется Эустома, но её не было в таблице `products` (есть только в `materials`). UI показывал «Не найдены: Эустома» | Добавлена миграция, добавляющая 3 варианта эустомы (белая, розовая, фиолетовая) в `products` как `FloristicProduct`; включена в `db.changelog-master.xml` |
| 2026-04-25 | `033-fill-all-bouquet-ingredients.xml` (новая) | Часть шаблонов букетов (BQ-00010–BQ-00021, кроме BQ-00015) создавались без ингредиентов — отсутствовал состав и пересчёт себестоимости | Миграция добавляет реалистичные ингредиенты (цветы, зелень, упаковка, ленты) для всех «пустых» букетов, пересчитывает `cost_price` и `total_price`; включена в `db.changelog-master.xml` |
| 2026-04-25 | `034-sync-template-prices-on-startup.xml` (новая) | После изменения/добавления состава букетов цены в карточках могли оставаться `0 ₽`, т.к. данные в БД не всегда были синхронизированы по `base_price/cost_price` | Добавлена `runAlways`-миграция: при каждом старте `bouquet-service` пересчитывает `bouquet_ingredients.total_price`, `bouquet_templates.cost_price` и заполняет `base_price` по `cost_price + markup_percent` для нулевых/пустых значений |
| 2026-04-25 | `035-add-packaging-and-moss-materials.xml` (новая) | Для шляпных коробок (Бархат) и корзин не хватало записей в `products` (PK-003, GR-M-001, PK-004) | Добавлены бархатная коробка, стабилизированный мох, плетеная корзина как `Material` в `products`; включена в `db.changelog-master.xml` |
| 2026-04-25 | `CacheWarmupConfig.java` (новый) | После миграций цены букетов показывались 0 ₽ из-за Redis-кэша со старыми данными | Добавлен `CommandLineRunner` для очистки всех кэшей шаблонов при старте приложения (bouquet-templates, bouquet-template-by-id, bouquet-top-selling, bouquet-top-rated) |
| 2026-04-25 | `Material.java` + `038-normalize-product-status-values.xml` (новые), `inventory-service/db.changelog-master.xml` | Страница сырья падала на `GET /api/products` с `500`: `Unrecognized discriminator value: Material`; после добавления материалов в `products` также встречался legacy-статус `IN_STOCK`, не совместимый с `ProductStatus` enum | Добавлена JPA-сущность `Material` (`@DiscriminatorValue("Material")`) для `SINGLE_TABLE`-иерархии `products`; добавлена миграция нормализации `status='IN_STOCK' -> 'AVAILABLE'` и подключена в master changelog |

### Ручные шаги (я не могу выполнить, нужно сделать в терминале)

Файлы в .gitignore занесены, но уже отслеживаются git-ом. Чтобы убрать их из индекса, не удаляя с диска:

```bat
git rm --cached hs_err_pid*.log replay_pid*.log ^
                _rgr_*.txt "ргр*.docx" ^
                temp_products.json temp_training.json temp_training_response.json ^
                HashGen.java _fix.py _fix_rgr.py ^
                build.log docker-build.log ^
                inv.log ps.txt
```

Пустую папку VKR-заготовки удалить руками:

```bat
rmdir /S /Q front_lavanda\app\vkr
```

Убедиться, что `.env` не в индексе:

```bat
git ls-files --error-unmatch .env
```

— если команда вернула non-zero, значит `.env` НЕ в git, всё ок. Если вернула имя — срочно: `git rm --cached .env` и смена всех секретов, которые в нём лежали.

### Как теперь собирать

Dockerfile-ы теперь self-contained: можно стартовать без предварительного `mvnw package`:

```bat
docker compose up -d --build
```

Если нужно пересобрать только часть:

```bat
docker compose up -d --build inventory-service bouquet-service order-service discount-service
```

Первый `--build` будет медленным (скачивание Maven-зависимостей), последующие — быстрыми за счёт кэша слоя `dependency:go-offline`.

> Historical note: до 2026-04-20 Dockerfile копировал **готовый** `target/*.jar`, поэтому без локального `mvnw package` деплоился устаревший код. Сейчас этого ограничения нет.

---

## Короткое резюме

Продукт **сильнее среднего ВКР** — архитектурно зрелый, с честным ML и реальной доменной моделью. Защищать можно уверенно. Но чтобы закрыть дырки, на которых могут «подрезать», до защиты **обязательно**:

1. Чистка репозитория + `.gitignore`.
2. Минимальный набор тестов (Testcontainers + Playwright).
3. DLT + readiness/liveness + multi-stage Dockerfile.
4. CRM-контур и/или `notification-service` — одна дополнительная фича с реальным бизнес-смыслом.
5. Исправление дублей и мусорных конфигов.

Приоритетный порядок работ: **тесты → DLT → чистка репо → CRM/notification → OpenAPI → CI/CD**. Остальное — по остаточному времени.
