# ML-модель ценообразования LAVANDA — Полная документация

## Оглавление

1. [Обзор системы](#обзор-системы)
2. [Архитектура](#архитектура)
3. [ML-модель скидок (LightGBM)](#ml-модель-скидок-lightgbm)
   - [Задача](#задача)
   - [Признаки (фичи)](#признаки-фичи)
   - [Таргет](#таргет)
   - [Архитектура модели](#архитектура-модели)
   - [Доверительный интервал (квантильная регрессия)](#доверительный-интервал-квантильная-регрессия)
4. [Источники обучающих данных](#источники-обучающих-данных)
   - [Синтетические данные](#синтетические-данные)
   - [Реальные данные из партий](#реальные-данные-из-партий)
   - [Логика выбора источника](#логика-выбора-источника)
5. [Прогноз спроса (Holt-Winters)](#прогноз-спроса-holt-winters)
6. [API-эндпоинты](#api-эндпоинты)
7. [Цепочка данных между сервисами](#цепочка-данных-между-сервисами)
8. [Партии и FIFO-ценообразование](#партии-и-fifo-ценообразование)
9. [Конфигурация](#конфигурация)
10. [Как перейти на реальные данные](#как-перейти-на-реальные-данные)

---

## Обзор системы

В проекте LAVANDA реализованы **две независимые ML-задачи**:

| Задача | Модель | Сервис | Назначение |
|--------|--------|--------|------------|
| Предсказание оптимальной скидки | LightGBM (gradient boosting) | `forecast-service` (Python) | Какую скидку поставить на партию цветов, чтобы она продалась, а не просрочилась |
| Прогноз спроса | Holt-Winters (exponential smoothing) | `forecast-service` (Python) | Сколько заказов / выручки будет в ближайшие N дней |

Оба живут в одном Python-микросервисе `forecast-service` (FastAPI), который общается с Java-сервисами через HTTP.

---

## Архитектура

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js)                        │
│                      front_lavanda/                              │
└──────────┬──────────────────────────────────┬────────────────────┘
           │                                  │
           ▼                                  ▼
┌────────────────────┐              ┌──────────────────────┐
│  inventory-service │              │    forecast-service   │
│  (Java, port 8082) │◄────HTTP────►│  (Python, port 8090) │
│                    │              │                       │
│  • FreshnessCalendar│             │  • LightGBM скидки    │
│  • FloristicProduct │             │  • Holt-Winters спрос │
│  • FIFO-ценообразов.│             │  • Квантильные модели │
│  • DiscountMlClient│              │                       │
└────────┬───────────┘              └───────────┬───────────┘
         │                                      │
         ▼                                      ▼
┌────────────────────┐              ┌──────────────────────┐
│  PostgreSQL        │              │  order-service        │
│  lavanda_inventory │              │  (Java, port 8081)    │
│                    │              │  Данные продаж        │
└────────────────────┘              └──────────────────────┘
```

### Поток предсказания скидки:

```
1. Пользователь нажимает «ML-скидка» на фронте
2. Frontend → PATCH /api/freshness/{id}/ml-discount (inventory-service)
3. inventory-service:FreshnessCalendarService.applyMlRecommendedDiscount()
   → собирает фичи из FreshnessCalendar (свежесть, температура, влажность, кол-во, категория)
   → вызывает DiscountMlClient → POST /api/pricing/predict (forecast-service)
4. forecast-service:pricing_engine.predict_discount()
   → прогоняет через LightGBM → возвращает скидку + доверительный интервал
5. inventory-service применяет скидку к партии + синхронизирует на FloristicProduct
6. Ответ возвращается на фронт
```

---

## ML-модель скидок (LightGBM)

### Задача

**Регрессия**: предсказать оптимальный `% скидки` (0–60%), при котором партия цветов с данными характеристиками будет продана.

### Признаки (фичи)

| # | Признак | Тип | Описание | Откуда |
|---|---------|-----|----------|--------|
| 1 | `freshness_pct` | float [0–100] | Процент свежести (100% = только поступил, 0% = просрочен) | `FreshnessCalendar.calculateFreshnessPercentage()` |
| 2 | `temperature` | float [−2…15] | Температура хранения (°C), идеал 2–6°C | `FreshnessCalendar.temperatureCelsius` |
| 3 | `humidity` | float [40–100] | Влажность хранения (%), идеал 80–90% | `FreshnessCalendar.humidityPercentage` |
| 4 | `day_of_week` | int [0–6] | День недели (0=пн, 6=вс) | Текущая дата |
| 5 | `month` | int [1–12] | Месяц | Текущая дата |
| 6 | `stock_quantity` | int [1–200] | Остаток данного цветка на складе | `FreshnessCalendar.quantity` |
| 7 | `days_remaining` | float [0–30] | Дней до истечения срока | `FreshnessCalendar.getDaysRemaining()` |
| 8 | `is_holiday_period` | float [0–1] | Праздничный период (спрос выше → скидка меньше) | Рассчитывается по дате |
| 9 | `flower_category_encoded` | int | Закодированная категория цветка (роза, лилия, гвоздика…) | `FloristicProduct.category.name` через `LabelEncoder` |

### Таргет

`optimal_discount` — оптимальная скидка (0–60%), целое число.

### Архитектура модели

```python
lgb.LGBMRegressor(
    n_estimators=300,      # количество деревьев
    max_depth=6,           # максимальная глубина
    learning_rate=0.05,    # скорость обучения
    num_leaves=31,         # листья (стандарт LightGBM)
    min_child_samples=20,  # мин. кол-во примеров в листе
    subsample=0.8,         # подвыборка строк
    colsample_bytree=0.8,  # подвыборка признаков
    reg_alpha=0.1,         # L1-регуляризация
    reg_lambda=0.1,        # L2-регуляризация
)
```

**Почему LightGBM:**
- Быстро обучается (< 1 сек на 15K записей)
- Хорошо работает с табличными данными
- Нативная поддержка квантильной регрессии
- Обрабатывает пропуски (NaN) без preprocessing
- Встроенная Feature Importance
- Не требует нормализации фич

### Доверительный интервал (квантильная регрессия)

Обучаются **3 модели параллельно**:

| Модель | Objective | Файл | Назначение |
|--------|-----------|-------|------------|
| Основная | `regression` (MSE) | `discount_model.pkl` | Предсказание скидки |
| Нижняя граница | `quantile`, α=0.1 | `discount_model_q10.pkl` | 10-й перцентиль |
| Верхняя граница | `quantile`, α=0.9 | `discount_model_q90.pkl` | 90-й перцентиль |

Это даёт **80% доверительный интервал** — интервал, в который попадает 80% реальных скидок.

**Ранее** доверительный интервал считался через «бутстрап деревьев» — итерировал по всем 300 деревьям модели. Это было:
- Медленно (300 предсказаний вместо 1)
- Методологически некорректно (variance boosting ≠ prediction uncertainty)

Квантильная регрессия — нативная возможность LightGBM, работает быстро и интерпретируется корректно.

---

## Источники обучающих данных

### Синтетические данные

Файл: `forecast-service/app/pricing_engine.py → _generate_training_data()`

Генерирует 15 000 записей с детерминированной формулой:

```
optimal_discount = base_discount(freshness)
                 + category_modifier(flower_type)
                 + temp_penalty(temperature)
                 + humidity_penalty(humidity)
                 + holiday_effect
                 + stock_effect
                 + weekend_effect
                 + season_effect
                 + urgency_effect
                 + gaussian_noise(σ=2)
```

**Плюсы:** модель работает сразу, не нужно ждать накопления данных.
**Минусы:** модель просто выучивает эту формулу. MAE ~2–3%, но это точность угадывания своего же генератора, а не реального бизнес-эффекта.

### Реальные данные из партий

Файл: `forecast-service/app/pricing_engine.py → _fetch_real_training_data()`

Загружает завершённые партии из `inventory-service`:

```
GET http://localhost:8082/inventory-service/api/freshness/training-data
```

Источник: таблица `freshness_calendar`. Каждая запись — закрытая партия:

| Поле | Откуда | Описание |
|------|--------|----------|
| `freshnessPercentage` | Рассчитывается из `deliveryDate`, `expiryDate`, `soldDate` | Свежесть на момент закрытия |
| `temperature` | `temperatureCelsius` | Температура хранения |
| `humidity` | `humidityPercentage` | Влажность |
| `stockQuantity` | `quantity` | Количество в партии |
| `daysRemaining` | `closedDate` - `expiryDate` | Дней до истечения на момент закрытия |
| `discountApplied` | `discountPercentage` | Какая скидка была применена |
| `dayOfWeek` | `closedDate.getDayOfWeek()` | День недели |
| `month` | `closedDate.getMonth()` | Месяц |
| **`sold`** | `isSold && !notes.contains("Списано")` | **Ключевое поле: продана ли партия реально** |
| `flowerCategory` | `flower.category.name` | Категория цветка |

**Ключевая логика обратной связи:**
```
Если sold = true  → скидка была достаточной → таргет = discountApplied 
Если sold = false → скидка была недостаточной → таргет = discountApplied + 15% (коррекция)
```

Таким образом модель учится: «при такой свежести и скидке X партия не продалась → нужно было дать больше».

### Логика выбора источника

```python
def train_model(force_synthetic=False, min_real_samples=None):
```

```
                         force_synthetic = True?
                              │
                    ┌─────────┴──────────┐
                   Да                    Нет
                    │                     │
             Синтетика              Загрузка реальных
              15 000                 из inventory-service
                                          │
                                    Реальных >= 50?
                                     (MIN_REAL_SAMPLES)
                                    ┌─────┴──────┐
                                   Да            Нет
                                    │             │
                             Только реальные  Реальных > 0?
                                             ┌────┴────┐
                                            Да         Нет
                                             │          │
                                      Смешанные     Синтетика
                                  (real + 15K synth)   15 000
```

Порог `MIN_REAL_SAMPLES` = 50 по умолчанию (настраивается через env `MIN_REAL_SAMPLES`).

---

## Прогноз спроса (Holt-Winters)

Файл: `forecast-service/app/forecast_engine.py`

### Модель

**Exponential Smoothing (Holt-Winters)** из `statsmodels`:
- Тренд: аддитивный (`trend="add"`)
- Сезонность: аддитивная (`seasonal="add"`)
- Период: 7 дней (недельный ритм)

### Данные

Загружаются из `order-service`:
```
GET http://localhost:8081/order-service/api/forecast/daily-sales
GET http://localhost:8081/order-service/api/forecast/product-sales
```

Период: последние 18 месяцев.

### Праздничные мультипликаторы

```python
HOLIDAY_EFFECTS = {
    (3, 8): 8.0,   # 8 Марта — ×8 к прогнозу
    (2, 14): 5.0,  # День Валентина — ×5
    (9, 1): 3.5,   # День знаний — ×3.5
    (10, 5): 3.0,  # День учителя — ×3
    (12, 31): 2.5, # Новый год — ×2.5
    (5, 9): 2.0,   # День Победы — ×2
}
```

Эти мультипликаторы применяются **поверх** прогноза Holt-Winters. Они захардкожены и не обучаются.

### Fallback

Если данных < 14 точек → скользящее среднее по последним 7 дням.

---

## API-эндпоинты

### forecast-service (Python, порт 8090)

#### Прогноз спроса

| Метод | URL | Описание |
|-------|-----|----------|
| POST | `/api/forecast/orders` | Прогноз количества заказов в день |
| POST | `/api/forecast/revenue` | Прогноз дневной выручки |
| POST | `/api/forecast/product` | Прогноз спроса на конкретный товар |
| GET | `/api/forecast/products` | Список товаров с доступным прогнозом |

#### ML-скидки

| Метод | URL | Описание |
|-------|-----|----------|
| POST | `/api/pricing/predict` | Предсказание скидки для одного товара |
| POST | `/api/pricing/predict-batch` | Пакетное предсказание для нескольких |
| POST | `/api/pricing/retrain` | Переобучение модели (с выбором источника) |
| GET | `/api/pricing/model-info` | Информация о текущей модели |

#### Переобучение (`POST /api/pricing/retrain`)

Тело запроса (опционально):
```json
{
  "force_synthetic": false,
  "min_real_samples": 50
}
```

Ответ:
```json
{
  "status": "retrained",
  "metrics": {
    "mae": 2.45,
    "rmse": 3.12,
    "train_samples": 12000,
    "test_samples": 3000,
    "real_samples": 0,
    "data_source": "synthetic",
    "feature_importance": {...},
    "known_categories": ["Роза", "Лилия", ...],
    "trained_at": "2026-02-25T10:30:00"
  }
}
```

### inventory-service (Java, порт 8082)

#### Свежесть / партии

| Метод | URL | Описание |
|-------|-----|----------|
| GET | `/api/freshness` | Все непроданные партии |
| GET | `/api/freshness/training-data` | **Экспорт обучающих данных для ML** |
| PATCH | `/api/freshness/{id}/ml-discount` | Применить ML-скидку (с fallback на правила) |
| PATCH | `/api/freshness/{id}/recommended-discount` | Правила (rule-based) |
| PATCH | `/api/freshness/{id}/sell` | Пометить как продано |
| POST | `/api/freshness/{id}/write-off` | Списать |

---

## Цепочка данных между сервисами

```
┌──────────────────────────────────────────────────────────────────┐
│ 1. ПОСТУПЛЕНИЕ ПАРТИИ                                           │
│                                                                  │
│ POST /api/freshness → создаёт FreshnessCalendar                 │
│ (batchNumber, flowerId, quantity, deliveryDate, expiryDate,      │
│  temperatureCelsius, humidityPercentage)                        │
└──────────────────────────────┬───────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│ 2. ПРИМЕНЕНИЕ ML-СКИДКИ                                         │
│                                                                  │
│ PATCH /api/freshness/{id}/ml-discount                            │
│ → inventory-service собирает фичи                                │
│ → вызывает forecast-service:POST /api/pricing/predict            │
│ → получает optimal_discount, confidence_low, confidence_high     │
│ → сохраняет discountPercentage в FreshnessCalendar               │
│ → синхронизирует на FloristicProduct.discountPercent              │
└──────────────────────────────┬───────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│ 3. ПРОДАЖА / СПИСАНИЕ                                           │
│                                                                  │
│ Продажа: PATCH /api/freshness/{id}/sell                          │
│   → isSold=true, soldDate=now                                    │
│                                                                  │
│ Списание: POST /api/freshness/{id}/write-off                     │
│   → isSold=true, soldDate=now, notes="Списано: причина"         │
│                                                                  │
│ Просрочка: автоматически при updateFreshnessStatuses()           │
│   → freshnessStatus=EXPIRED, isSold остаётся false              │
└──────────────────────────────┬───────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│ 4. ОБУЧЕНИЕ НА РЕАЛЬНЫХ ДАННЫХ                                   │
│                                                                  │
│ POST /api/pricing/retrain                                        │
│ → forecast-service → GET /api/freshness/training-data            │
│ → получает все завершённые партии (sold ∪ expired)               │
│ → если >= 50 → обучает только на реальных                        │
│ → если < 50 → смешивает с синтетикой                            │
│ → сохраняет 3 модели (mean, q10, q90) + LabelEncoder            │
└──────────────────────────────────────────────────────────────────┘
```

---

## Партии и FIFO-ценообразование

### Модель данных: `FreshnessCalendar`

```sql
freshness_calendar (
  id                  BIGINT PRIMARY KEY,
  flower_id           BIGINT REFERENCES products(id),
  batch_number        VARCHAR(100) NOT NULL,
  quantity            INTEGER NOT NULL,
  delivery_date       DATE NOT NULL,
  expiry_date         DATE NOT NULL,
  freshness_status    VARCHAR(50) NOT NULL,  -- FRESH/GOOD/FAIR/POOR/CRITICAL/EXPIRED
  storage_conditions  VARCHAR(200),
  temperature_celsius INTEGER,
  humidity_percentage INTEGER,
  discount_percentage INTEGER DEFAULT 0,
  is_sold             BOOLEAN DEFAULT FALSE,
  sold_date           DATE,
  notes               TEXT,
  created_at          TIMESTAMP,
  updated_at          TIMESTAMP
)
```

### Статусы свежести

| Статус | Свежесть % | Описание |
|--------|-----------|----------|
| `FRESH` | 80–100% | Свежий товар |
| `GOOD` | 50–79% | Хорошее состояние |
| `FAIR` | 30–49% | Удовлетворительное |
| `POOR` | 10–29% | Плохое, нужна скидка |
| `CRITICAL` | 1–9% | Критическое, срочная продажа |
| `EXPIRED` | 0% | Просрочен |

### FIFO-ценообразование

При вызове `FloristicProductService.getEffectivePrice(productId)`:
1. Ищутся все **активные непроданные** партии цветка (не EXPIRED)
2. Сортируются по `expiryDate ASC` (самая старая первой)
3. Берётся скидка **самой старой** партии
4. Эта скидка применяется к цене продукта

```java
// FloristicProductService.java
List<FreshnessCalendar> batches = freshnessCalendarRepository
    .findOldestActiveBatchByFlowerId(productId);  // ORDER BY expiryDate ASC
FreshnessCalendar oldest = batches.get(0);
discount = oldest.getDiscountPercentage();
effectivePrice = originalPrice * (100 - discount) / 100;
```

---

## Конфигурация

### Переменные окружения (forecast-service)

| Переменная | По умолчанию | Описание |
|-----------|-------------|----------|
| `ORDER_SERVICE_URL` | `http://localhost:8081/order-service` | URL order-service |
| `INVENTORY_SERVICE_URL` | `http://localhost:8082/inventory-service` | URL inventory-service |
| `FORECAST_HORIZON_DAYS` | `30` | Горизонт прогноза по умолчанию |
| `MIN_REAL_SAMPLES` | `50` | Мин. кол-во реальных записей для обучения |
| `FORECAST_HOST` | `0.0.0.0` | Хост сервера |
| `FORECAST_PORT` | `8090` | Порт сервера |

### Файлы моделей (forecast-service/ml_models/)

| Файл | Описание |
|------|----------|
| `discount_model.pkl` | Основная модель (mean regression) |
| `discount_model_q10.pkl` | Квантильная модель (10-й перцентиль) |
| `discount_model_q90.pkl` | Квантильная модель (90-й перцентиль) |
| `category_encoder.pkl` | LabelEncoder для категорий цветов |

### inventory-service (application.yml)

```yaml
pricing:
  ml-service-url: http://localhost:8090  # URL forecast-service
```

---

## Как перейти на реальные данные

### Что уже есть

1. ✅ Партии с полными данными (`FreshnessCalendar`)
2. ✅ Отметка продажи (`markAsSold`) и списания (`writeOff`)
3. ✅ Endpoint экспорта обучающих данных (`GET /api/freshness/training-data`)
4. ✅ Автоматическая загрузка реальных данных при переобучении
5. ✅ Смешивание с синтетикой если данных мало

### Что нужно делать

1. **Работать через систему** — регистрировать поступление партий, продажи и списания
2. **Периодически переобучать** — вызывать `POST /api/pricing/retrain`
   - Можно вручную через API
   - Можно добавить в cron / scheduler (например раз в неделю)
3. **Следить за метриками** — `GET /api/pricing/model-info`
   - `data_source: "real"` → модель работает на реальных данных
   - `real_samples: N` → сколько партий использовано
   - `mae` / `rmse` → качество модели

### Ожидаемые сроки

| Этап | Партий | Качество |
|------|--------|----------|
| Первые недели | 0–20 | Синтетика. Работает, но по формулам. |
| 1–2 месяца | 20–50 | Смешанные данные. Модель начинает адаптироваться. |
| 3+ месяцев | 50+ | Только реальные. Модель учитывает реальные паттерны магазина. |

### Что модель выучит из реальных данных

- Какие цветы продаются легче (реальный спрос vs формула)
- Какие скидки реально работают в конкретном магазине
- Зависимость от дня недели / сезона конкретно для вашей локации
- Ваших конкретных поставщиков (через категории и условия хранения)
