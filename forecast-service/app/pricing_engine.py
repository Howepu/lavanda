import json
import logging
import threading
from datetime import date, datetime
from pathlib import Path
from typing import Optional

import joblib
import httpx
import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error
from sklearn.preprocessing import LabelEncoder

from app.config import INVENTORY_SERVICE_URL, MIN_REAL_SAMPLES
from app.holidays import holiday_weight_mmdd
from app.pricing_models import DiscountPredictionRequest, DiscountPredictionResponse

logger = logging.getLogger(__name__)

MODEL_DIR = Path(__file__).parent.parent / "ml_models"
MODEL_PATH = MODEL_DIR / "discount_model.joblib"
MODEL_LOW_PATH = MODEL_DIR / "discount_model_q10.joblib"
MODEL_HIGH_PATH = MODEL_DIR / "discount_model_q90.joblib"
CATEGORY_ENCODER_PATH = MODEL_DIR / "category_encoder.joblib"
MODEL_METADATA_PATH = MODEL_DIR / "discount_model_meta.json"
MODEL_SCHEMA_VERSION = 9  # улучшенная синтетика: расширенный диапазон скидок

# Основная модель (median/mean) + квантильные для доверительных интервалов
_model: Optional[lgb.LGBMRegressor] = None
_model_low: Optional[lgb.LGBMRegressor] = None
_model_high: Optional[lgb.LGBMRegressor] = None
_category_encoder: Optional[LabelEncoder] = None
_model_metrics: dict = {}
_data_source: str = "unknown"

# Защита от гонки при параллельной первой инициализации (lifespan-bootstrap +
# одновременные /api/pricing/predict).
_model_lock = threading.Lock()

# Известные категории цветов (будет обновляться при обучении)
_known_categories: list[str] = []


# ======================== ГЕНЕРАЦИЯ СИНТЕТИЧЕСКИХ ДАННЫХ ========================

def _generate_training_data(n_samples: int = 8000) -> pd.DataFrame:
    """
    Генерирует синтетические обучающие данные, имитирующие
    реальные паттерны продаж цветочного магазина.

    Фичи:
      - freshness_pct: % свежести (0-100)
      - temperature: температура хранения (°C)
      - humidity: влажность (%)
      - day_of_week: день недели (0=пн, 6=вс)
      - month: месяц (1-12)
      - stock_quantity: остаток на складе
      - days_remaining: дней до истечения
      - is_holiday_period: праздничный ли период
      - flower_category_encoded: закодированная категория цветка

    Таргет:
      - optimal_discount: оптимальная скидка (0-60%), при которой товар продаётся
    """
    rng = np.random.default_rng(None)  # без фиксированного seed — каждый retrain даёт новые данные

    # Генерируем фичи
    # Смещённое распределение свежести: больше образцов в «проблемных» зонах 30-70%
    freshness_parts = np.concatenate([
        rng.uniform(0, 35, n_samples // 4),    # критичная свежесть (много скидок)
        rng.uniform(35, 65, n_samples // 2),   # средняя зона (интересный диапазон)
        rng.uniform(65, 100, n_samples // 4),  # свежие (небольшие скидки)
    ])
    rng.shuffle(freshness_parts)
    freshness_pct = freshness_parts[:n_samples]
    temperature = rng.normal(4, 4, n_samples).clip(-2, 18)
    humidity = rng.normal(82, 12, n_samples).clip(40, 100)
    day_of_week = rng.integers(0, 7, n_samples)
    month = rng.integers(1, 13, n_samples)
    # Нелинейное распределение остатков: больше образцов с большим запасом
    stock_quantity = np.where(
        rng.uniform(0, 1, n_samples) < 0.3,
        rng.integers(1, 30, n_samples),   # мало товара
        rng.integers(30, 300, n_samples)  # много товара — давление на скидку
    ).astype(int)
    days_remaining = (freshness_pct / 100 * rng.uniform(3, 16, n_samples)).clip(0, 30)

    # Категории цветов с разными базовыми характеристиками
    categories = ["Роза", "Хризантема", "Лилия", "Тюльпан", "Гербера", "Гвоздика", "Пион", "Орхидея", "Зелень"]
    flower_category = rng.choice(categories, n_samples)

    # Разная скорость увядания по категориям (влияет на скидку)
    category_freshness_modifier = {
        "Роза": 0,
        "Хризантема": -3,      # дольше хранится → меньше скидка
        "Лилия": 2,            # быстрее вянет
        "Тюльпан": 1,
        "Гербера": -1,
        "Гвоздика": -5,        # самый стойкий
        "Пион": 4,             # быстро вянет, дорогой
        "Орхидея": -2,         # стойкая
        "Зелень": -1,          # стойкая, но требует объёма
    }

    # Праздничные периоды: берём веса из единого модуля holidays,
    # предполагая случайный день внутри месяца (для синтетики это корректнее,
    # чем выдавать фиксированное окно целому месяцу).
    synth_day = rng.integers(1, 29, n_samples)
    is_holiday = np.array([
        holiday_weight_mmdd(int(month[i]), int(synth_day[i]))
        for i in range(n_samples)
    ], dtype=float)

    # === Моделируем оптимальную скидку (непрерывная функция, отличная от rule-based) ===
    # Более крутой sigmoid: скидки начинаются раньше и растут быстрее
    # При freshness=90% → ~4%, 70% → ~10%, 50% → ~22%, 30% → ~42%, 10% → ~57%
    base_discount = 62.0 / (1.0 + np.exp(0.10 * (freshness_pct - 45)))

    # Минимальный базовый уровень скидки: даже свежий товар имеет небольшую скидку
    # из-за операционных издержек, конкуренции и сезонных факторов
    min_base = np.where(stock_quantity > 50, 3.0, 1.5)

    # Модификатор по категории цветка (существенный — до ±8)
    cat_modifier = np.array([category_freshness_modifier.get(c, 0) for c in flower_category], dtype=float)

    # Температурный штраф — влияет сильнее при низкой свежести
    temp_penalty = np.where(temperature > 8, (temperature - 8) * 1.5 * (1 + (100 - freshness_pct) / 100), 0.0)
    temp_penalty = temp_penalty + np.where(temperature < 0, np.abs(temperature) * 2.0, 0.0)
    # Оптимальная температура 2-6°C — небольшой бонус
    temp_penalty = temp_penalty - np.where((temperature >= 2) & (temperature <= 6), 2.0, 0.0)

    humidity_penalty = np.where(humidity < 60, (60 - humidity) * 0.4, 0.0)
    humidity_penalty = humidity_penalty + np.where(humidity > 95, (humidity - 95) * 0.6, 0.0)
    # Оптимальная влажность 80-90% — бонус
    humidity_penalty = humidity_penalty - np.where((humidity >= 80) & (humidity <= 90), 1.5, 0.0)

    # Праздничный спрос — скидки снижаются значительно
    holiday_effect = -is_holiday * 12.0

    # Складской остаток — нелинейная зависимость, более агрессивная
    stock_effect = np.log1p(np.maximum(stock_quantity.astype(float) - 20.0, 0.0)) * 1.8

    # Выходные — повышенный спрос, меньше скидка
    weekend_effect = np.where((day_of_week == 4) | (day_of_week == 5), -4.0, 0.0)
    weekend_effect = weekend_effect + np.where(day_of_week == 6, -2.5, 0.0)
    # Понедельник/вторник — низкий спрос
    weekend_effect = weekend_effect + np.where(day_of_week <= 1, 2.0, 0.0)

    # Сезонность — плавная синусоида + зимний эффект
    season_effect = 3.0 * np.sin(2 * np.pi * (month - 1) / 12.0) + np.where((month >= 11) | (month <= 2), 2.0, 0.0)

    # Срочность — более сильный эффект при малом остатке дней
    # days=0: +25%, days=1: +14%, days=3: +4.5%, days=7: +0.3%
    urgency_effect = 25.0 * np.exp(-0.9 * days_remaining)

    # Взаимодействие фич: свежесть × остаток
    interaction_freshness_stock = np.where(
        (freshness_pct < 50) & (stock_quantity > 80),
        (50.0 - freshness_pct) * 0.1 * np.log1p(stock_quantity.astype(float) - 80.0),
        0.0
    )

    optimal_discount = (
        base_discount
        + min_base
        + cat_modifier
        + temp_penalty
        + humidity_penalty
        + holiday_effect
        + stock_effect
        + weekend_effect
        + season_effect
        + urgency_effect
        + interaction_freshness_stock
        + rng.normal(0, 5, n_samples)  # больше шума для разнообразия
    )

    # Минимальная скидка 2% для всего кроме праздников при высокой свежести
    min_discount = np.where((freshness_pct > 80) & (is_holiday > 0.5), 0.0, 2.0)
    optimal_discount = np.maximum(optimal_discount, min_discount)

    # НЕ округляем до целых — оставляем непрерывный таргет для модели
    optimal_discount = np.clip(optimal_discount, 0, 60).round(1)

    df = pd.DataFrame({
        "freshness_pct": freshness_pct.round(1),
        "temperature": temperature.round(1),
        "humidity": humidity.round(1),
        "day_of_week": day_of_week,
        "month": month,
        "stock_quantity": stock_quantity,
        "days_remaining": days_remaining.round(1),
        "is_holiday_period": is_holiday,
        "flower_category": flower_category,
        "optimal_discount": optimal_discount,
    })

    return df


# ======================== ЗАГРУЗКА РЕАЛЬНЫХ ДАННЫХ ========================

def _fetch_real_training_data() -> Optional[pd.DataFrame]:
    """
    Загружает реальные обучающие данные из inventory-service.
    Каждая запись = закрытая партия (продана / списана / просрочена).
    """
    url = f"{INVENTORY_SERVICE_URL}/api/freshness/training-data"
    logger.info("Загрузка реальных данных из %s ...", url)

    # Отдельные короткие тайм-ауты: быстро видим, что inventory не поднят, и
    # сразу падаем в synthetic-fallback, не блокируя bootstrap сервиса.
    timeout = httpx.Timeout(connect=2.0, read=5.0, write=2.0, pool=2.0)
    try:
        with httpx.Client(timeout=timeout) as client:
            resp = client.get(url)
            resp.raise_for_status()
            raw_data = resp.json()
    except Exception as e:
        logger.warning("Не удалось загрузить реальные данные: %s", e)
        return None

    if not raw_data:
        logger.info("Inventory-service вернул 0 записей")
        return None

    df = pd.DataFrame(raw_data)
    logger.info("Получено %d реальных записей из inventory-service", len(df))

    # Маппинг полей inventory -> наши фичи
    rename_map = {
        "freshnessPercentage": "freshness_pct",
        "temperature": "temperature",
        "humidity": "humidity",
        "stockQuantity": "stock_quantity",
        "daysRemaining": "days_remaining",
        "discountApplied": "optimal_discount",
        "dayOfWeek": "day_of_week",
        "month": "month",
        "sold": "sold",
        "flowerName": "flower_name",
        "flowerCategory": "flower_category",
    }
    df = df.rename(columns=rename_map)

    # Приводим ВСЕ числовые колонки к float, чтобы избежать dtype-конфликтов при арифметике numpy
    for col in ["optimal_discount", "freshness_pct", "temperature", "humidity",
                "stock_quantity", "days_remaining", "day_of_week", "month"]:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce").astype(float)

    # Заполняем пропуски
    df["temperature"] = df["temperature"].fillna(4.0)
    df["humidity"] = df["humidity"].fillna(85.0)
    df["stock_quantity"] = df["stock_quantity"].fillna(10)
    df["days_remaining"] = df["days_remaining"].fillna(7.0)
    if "flower_name" in df.columns:
        df["flower_category"] = df.get("flower_name").fillna(df.get("flower_category"))
    df["flower_category"] = df["flower_category"].fillna("Unknown")

    # Считаем is_holiday_period по дате.
    # Если в данных есть поле batchDate или createdAt — используем реальный день,
    # иначе берём 15-е как приближение.
    date_col = next((c for c in ("batchDate", "createdAt", "batch_date", "created_at")
                     if c in df.columns), None)
    if date_col is not None:
        def _holiday_from_date(val, month_fallback):
            try:
                parsed = pd.to_datetime(val, errors="coerce")
                if pd.notna(parsed):
                    return _check_holiday_period(parsed.month, parsed.day)
            except Exception:
                pass
            return _check_holiday_period(int(month_fallback) if pd.notna(month_fallback) else 1, 15)

        df["is_holiday_period"] = df.apply(
            lambda row: _holiday_from_date(row[date_col], row.get("month", 1)), axis=1
        )
        logger.info("is_holiday_period рассчитан по реальным датам из колонки '%s'", date_col)
    else:
        df["is_holiday_period"] = df.apply(
            lambda row: _check_holiday_period(
                int(row["month"]) if pd.notna(row.get("month")) else 1,
                15  # приближение — реальная дата партии не передана inventory-service
            ), axis=1
        )
        logger.debug("is_holiday_period рассчитан по mid-month (day=15); "
                     "добавьте batchDate в /api/freshness/training-data для точности")

    # Для непроданных партий — скорректируем скидку вверх (она была недостаточной)
    # Это ключевая логика: если партия НЕ продалась при скидке X,
    # значит оптимальная скидка была выше
    if "sold" in df.columns:
        not_sold_mask = df["sold"] == False
        df.loc[not_sold_mask, "optimal_discount"] = np.minimum(
            df.loc[not_sold_mask, "optimal_discount"] + 15,
            60
        )
        logger.info(
            "Скорректировали скидку для %d непроданных партий (+15%%)",
            not_sold_mask.sum()
        )

    # Убираем строки без таргета
    df = df.dropna(subset=["freshness_pct", "optimal_discount"])
    df["optimal_discount"] = df["optimal_discount"].astype(float).clip(0, 60).round(1)

    required_cols = [
        "freshness_pct", "temperature", "humidity", "day_of_week",
        "month", "stock_quantity", "days_remaining", "is_holiday_period",
        "flower_category", "optimal_discount",
    ]
    for col in required_cols:
        if col not in df.columns:
            logger.warning("Отсутствует колонка %s в реальных данных", col)
            return None

    return df[required_cols]


# ======================== ОБУЧЕНИЕ ========================

def _get_feature_columns() -> list[str]:
    return [
        "freshness_pct", "temperature", "humidity",
        "day_of_week", "month", "stock_quantity",
        "days_remaining", "is_holiday_period",
        "flower_category_encoded",
    ]


def _encode_categories(df: pd.DataFrame, fit: bool = False) -> pd.DataFrame:
    """Кодирует flower_category в числовой признак."""
    global _category_encoder, _known_categories

    df = df.copy()

    if fit:
        _category_encoder = LabelEncoder()
        df["flower_category_encoded"] = _category_encoder.fit_transform(
            df["flower_category"].astype(str)
        )
        _known_categories = list(_category_encoder.classes_)
    else:
        if _category_encoder is None:
            df["flower_category_encoded"] = 0
        else:
            # Неизвестные категории → -1
            cat_str = df["flower_category"].astype(str)
            known = set(_category_encoder.classes_)
            df["flower_category_encoded"] = cat_str.apply(
                lambda x: int(_category_encoder.transform([x])[0]) if x in known else -1
            )

    return df


def _load_model_metadata() -> Optional[dict]:
    if not MODEL_METADATA_PATH.exists():
        return None

    try:
        with open(MODEL_METADATA_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        logger.warning("Не удалось прочитать метаданные модели: %s", e)
        return None


def _save_model_metadata(metadata: dict) -> None:
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    with open(MODEL_METADATA_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, ensure_ascii=False, indent=2)


def _model_schema_matches(metadata: Optional[dict]) -> bool:
    if not metadata:
        return False

    return (
        metadata.get("schema_version") == MODEL_SCHEMA_VERSION
        and metadata.get("feature_columns") == _get_feature_columns()
    )


def train_model(force_synthetic: bool = False, min_real_samples: Optional[int] = None) -> dict:
    """
    Обучает LightGBM модели на данных.

    Логика выбора данных:
    1. Пытаемся загрузить реальные данные из inventory-service
    2. Если реальных записей >= min_real_samples → обучаемся на них
    3. Если реальных < min_real_samples, но > 0 → смешиваем с синтетикой
    4. Если реальных нет или force_synthetic → чистая синтетика

    Обучает 3 модели:
    - Основная (mean) для предсказания скидки
    - Квантиль 0.1 (нижняя граница)
    - Квантиль 0.9 (верхняя граница)

    Возвращает метрики.
    """
    global _model, _model_low, _model_high, _model_metrics, _data_source

    threshold = min_real_samples or MIN_REAL_SAMPLES
    real_df = None if force_synthetic else _fetch_real_training_data()

    # Определяем источник данных
    if real_df is not None and len(real_df) >= threshold:
        df = real_df
        _data_source = "real"
        logger.info("Обучение на РЕАЛЬНЫХ данных: %d записей (порог: %d)", len(df), threshold)
    elif real_df is not None and len(real_df) > 0:
        synthetic_df = _generate_training_data()
        df = pd.concat([real_df, synthetic_df], ignore_index=True)
        _data_source = "mixed"
        logger.info(
            "Обучение на СМЕШАННЫХ данных: %d реальных + %d синтетических = %d",
            len(real_df), len(synthetic_df), len(df),
        )
    else:
        df = _generate_training_data()
        _data_source = "synthetic"
        logger.info("Обучение на СИНТЕТИЧЕСКИХ данных: %d записей", len(df))

    # Кодируем категории
    df = _encode_categories(df, fit=True)

    features = _get_feature_columns()
    X = df[features]
    y = df["optimal_discount"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    logger.info("Обучение LightGBM моделей... train=%d, test=%d", len(X_train), len(X_test))

    # На обучении используем все ядра, на инференсе потом переключим n_jobs=1.
    base_params = dict(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.07,
        num_leaves=31,
        min_child_samples=20,
        subsample=0.8,
        colsample_bytree=0.8,
        reg_alpha=0.1,
        reg_lambda=0.1,
        random_state=42,
        verbose=-1,
        n_jobs=-1,
    )

    # Основная модель (среднее)
    model = lgb.LGBMRegressor(**base_params)
    model.fit(X_train, y_train)

    # Квантильные модели для доверительного интервала.
    # Квантильная задача чувствительнее — даём чуть больше итераций и меньшие
    # требования к листу, но уже без 500 деревьев, которые раньше сильно
    # раздували per-request latency.
    quantile_params = dict(base_params)
    quantile_params.update(
        n_estimators=250,
        learning_rate=0.05,
        min_child_samples=15,
        num_leaves=31,
    )

    model_low = lgb.LGBMRegressor(objective="quantile", alpha=0.1, **quantile_params)
    model_low.fit(X_train, y_train)

    model_high = lgb.LGBMRegressor(objective="quantile", alpha=0.9, **quantile_params)
    model_high.fit(X_train, y_train)

    # Переключаем все три модели в однопоточный инференс. Для single-row predict
    # threading overhead обычно больше, чем сам расчёт деревьев, и дают выигрыш
    # в 2-3 раза по латентности.
    for m in (model, model_low, model_high):
        try:
            m.set_params(n_jobs=1)
            if getattr(m, "booster_", None) is not None:
                m.booster_.params["num_threads"] = 1
        except Exception:
            pass

    # Защита: если квантильная модель выродилась (выдаёт константу) —
    # логируем предупреждение, но не падаем, фронт сможет всё равно показать основной прогноз.
    try:
        q90_spread = float(np.std(model_high.predict(X_test)))
        q10_spread = float(np.std(model_low.predict(X_test)))
        if q90_spread < 0.5 or q10_spread < 0.5:
            logger.warning(
                "Квантильная модель выглядит вырожденной: std(q10)=%.2f std(q90)=%.2f",
                q10_spread, q90_spread,
            )
    except Exception as e:
        logger.warning("Не удалось проверить разброс квантильных моделей: %s", e)

    # Метрики на тесте
    y_pred = model.predict(X_test)
    y_pred_clipped = np.clip(np.round(y_pred), 0, 60)

    mae = round(float(mean_absolute_error(y_test, y_pred_clipped)), 2)
    rmse = round(float(np.sqrt(mean_squared_error(y_test, y_pred_clipped))), 2)

    # Feature importance
    importance = dict(zip(features, model.feature_importances_.tolist()))

    _model = model
    _model_low = model_low
    _model_high = model_high

    real_count = len(real_df) if real_df is not None else 0
    _model_metrics = {
        "mae": mae,
        "rmse": rmse,
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "real_samples": real_count,
        "data_source": _data_source,
        "feature_importance": importance,
        "known_categories": _known_categories,
        "feature_columns": features,
        "schema_version": MODEL_SCHEMA_VERSION,
        "trained_at": datetime.now().isoformat(),
    }

    # Сохраняем все модели на диск
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODEL_PATH, compress=3)
    joblib.dump(model_low, MODEL_LOW_PATH, compress=3)
    joblib.dump(model_high, MODEL_HIGH_PATH, compress=3)
    if _category_encoder is not None:
        joblib.dump(_category_encoder, CATEGORY_ENCODER_PATH, compress=3)

    _save_model_metadata(_model_metrics)

    logger.info(
        "Модели обучены. MAE=%.2f, RMSE=%.2f, source=%s, real_samples=%d",
        mae, rmse, _data_source, real_count,
    )
    return _model_metrics


def load_or_train_model() -> dict:
    """Загружает модели с диска или обучает новые. Потокобезопасно."""
    global _model, _model_low, _model_high, _model_metrics, _category_encoder, _known_categories, _data_source

    if _model is not None:
        return _model_metrics

    with _model_lock:
        # Двойная проверка после захвата lock — другой поток мог уже инициализировать.
        if _model is not None:
            return _model_metrics
        return _load_or_train_locked()


def _load_or_train_locked() -> dict:
    global _model, _model_low, _model_high, _model_metrics, _category_encoder, _known_categories, _data_source

    all_exist = MODEL_PATH.exists() and MODEL_LOW_PATH.exists() and MODEL_HIGH_PATH.exists()
    if all_exist:
        try:
            metadata = _load_model_metadata()
            if not _model_schema_matches(metadata):
                logger.info("Схема модели изменилась или метаданные отсутствуют, переобучаем модель")
                return train_model()

            _model = joblib.load(MODEL_PATH)
            _model_low = joblib.load(MODEL_LOW_PATH)
            _model_high = joblib.load(MODEL_HIGH_PATH)
            if CATEGORY_ENCODER_PATH.exists():
                _category_encoder = joblib.load(CATEGORY_ENCODER_PATH)
                _known_categories = list(_category_encoder.classes_)

            # Однопоточный инференс (см. train_model: threading overhead на single-row).
            for m in (_model, _model_low, _model_high):
                try:
                    m.set_params(n_jobs=1)
                    if getattr(m, "booster_", None) is not None:
                        m.booster_.params["num_threads"] = 1
                except Exception:
                    pass
            logger.info("Все модели загружены с диска")
            _model_metrics = metadata or {"loaded_from": str(MODEL_DIR), "status": "loaded"}
            _model_metrics.setdefault("loaded_from", str(MODEL_DIR))
            _model_metrics.setdefault("status", "loaded")
            _data_source = _model_metrics.get("data_source", "loaded")
            return _model_metrics
        except Exception as e:
            logger.warning("Не удалось загрузить модели: %s. Переобучаем.", e)

    return train_model()


# ======================== ПРЕДСКАЗАНИЕ ========================

def predict_discount(request: DiscountPredictionRequest) -> DiscountPredictionResponse:
    """Предсказывает оптимальную скидку для товара."""
    if _model is None:
        load_or_train_model()

    if _model is None:
        raise RuntimeError("Модель не обучена")

    today = date.today()
    is_holiday = _check_holiday_period(today.month, today.day)

    # Кодируем категорию
    flower_cat = request.flower_category or "Unknown"
    cat_encoded = 0
    if _category_encoder is not None:
        known = set(_category_encoder.classes_)
        if flower_cat in known:
            cat_encoded = int(_category_encoder.transform([flower_cat])[0])
        else:
            cat_encoded = -1

    # Используем numpy-вектор вместо pandas DataFrame: для одиночного predict
    # это экономит 5-10мс на запрос (DataFrame конструируется ~на порядок дольше,
    # чем сам LightGBM.predict для 1 строки).
    features_dict = {
        "freshness_pct": request.freshness_percentage,
        "temperature": request.temperature if request.temperature is not None else 4,
        "humidity": request.humidity if request.humidity is not None else 85,
        "day_of_week": today.weekday(),
        "month": today.month,
        "stock_quantity": request.stock_quantity if request.stock_quantity is not None else 10,
        "days_remaining": max(request.days_remaining or 0, 0),
        "is_holiday_period": is_holiday,
        "flower_category_encoded": cat_encoded,
    }

    feature_order = _get_feature_columns()
    features = np.array([[features_dict[col] for col in feature_order]], dtype=np.float64)

    prediction = float(_model.predict(features)[0])

    # Квантильный доверительный интервал
    if _model_low is not None and _model_high is not None:
        low_pred = float(np.clip(_model_low.predict(features)[0], 0, 60))
        high_pred = float(np.clip(_model_high.predict(features)[0], 0, 60))
        # Гарантируем разумный интервал
        if low_pred >= prediction:
            low_pred = max(0.0, prediction - 3.0)
        if high_pred <= prediction:
            high_pred = min(60.0, prediction + 3.0)
    else:
        low_pred = max(0.0, prediction - 5.0)
        high_pred = min(60.0, prediction + 5.0)

    rule_based = _rule_based_discount(request.freshness_percentage)
    policy_floor = _adaptive_policy_floor(
        request.freshness_percentage,
        request.days_remaining,
        request.stock_quantity,
    )

    # Плавный блендинг: при высокой свежести ML доминирует, floor почти не действует;
    # при низкой свежести floor включается как safety-net.
    # floor_weight(freshness) — сигмоида, центр смещён на 45% свежести (было 35), чтобы защищать раньше.
    floor_weight = float(1.0 / (1.0 + np.exp((request.freshness_percentage - 45.0) / 8.0)))
    # Дополнительный буст веса floor при срочном дедлайне (< 2 дней)
    remaining = max(float(request.days_remaining or 0.0), 0.0)
    urgency_boost = float(np.clip((2.0 - remaining) / 2.0, 0.0, 1.0)) * 0.3
    floor_weight = float(np.clip(floor_weight + urgency_boost, 0.0, 1.0))

    # Итог: ML-прогноз задаёт форму, floor вытягивает только снизу и только для критичных партий.
    softfloor_target = max(prediction, policy_floor)
    final_discount = float(
        np.clip(
            prediction * (1.0 - floor_weight) + softfloor_target * floor_weight,
            0.0,
            60.0,
        )
    )
    optimal_discount = int(np.clip(round(final_discount), 0, 60))
    low_pred = int(np.clip(round(low_pred), 0, 60))
    high_pred = int(np.clip(round(high_pred), 0, 60))

    if low_pred >= optimal_discount:
        low_pred = max(0, optimal_discount - 3)
    if high_pred <= optimal_discount:
        high_pred = min(60, optimal_discount + 3)

    return DiscountPredictionResponse(
        optimal_discount=optimal_discount,
        confidence_low=low_pred,
        confidence_high=high_pred,
        rule_based_discount=rule_based,
        model_name="LightGBM + soft-blend floor",
        features_used={
            "freshness_pct": request.freshness_percentage,
            "temperature": request.temperature,
            "humidity": request.humidity,
            "day_of_week": today.weekday(),
            "month": today.month,
            "stock_quantity": request.stock_quantity,
            "days_remaining": request.days_remaining,
            "is_holiday_period": is_holiday,
            "flower_category": flower_cat,
            "raw_ml_prediction": round(prediction, 1),
            "policy_floor": round(policy_floor, 1),
            "floor_weight": round(floor_weight, 2),
            "pricing_policy": "soft_blend",
        },
        data_source=_data_source,
    )


# ======================== ВСПОМОГАТЕЛЬНЫЕ ========================

def _check_holiday_period(month: int, day: int) -> float:
    """Тонкая обёртка вокруг общего модуля `app.holidays`.

    Оставлена для совместимости с остальным кодом, который уже импортирует этот
    символ. Источник правды по праздничным окнам — `app.holidays`.
    """
    return holiday_weight_mmdd(month, day)


def _rule_based_discount(freshness_pct: float) -> int:
    """Старые захардкоженные правила для сравнения (теперь синхронно с Java)."""
    if freshness_pct <= 25:
        return 50
    elif freshness_pct <= 40:
        return 30
    elif freshness_pct <= 55:
        return 20
    elif freshness_pct <= 70:
        return 10
    elif freshness_pct <= 85:
        return 5
    return 0


def _adaptive_policy_floor(
    freshness_pct: float,
    days_remaining: float | None,
    stock_quantity: int | None,
) -> float:
    """Сглаживает manual-шкалу и добавляет давление по срочности и остатку."""
    freshness = float(np.clip(freshness_pct, 0.0, 100.0))
    remaining = max(float(days_remaining or 0.0), 0.0)
    stock = max(float(stock_quantity or 0.0), 0.0)

    # База floor: safety-net для разных уровней свежести.
    # Делаем более агрессивным в среднем диапазоне (30-50%) и добавляем старт с 85%
    freshness_floor = float(np.interp(
        freshness,
        [0.0, 25.0, 40.0, 55.0, 70.0, 85.0, 100.0],
        [55.0, 40.0, 28.0, 18.0, 10.0, 4.0, 0.0],
    ))

    # Uplift работает только для реально свежести <45%, плавно.
    freshness_uplift = max(0.0, (45.0 - freshness) / 20.0) * 1.2
    urgency_pressure = max(0.0, 7.0 - remaining) * 0.35
    stock_pressure = np.log1p(max(stock - 20.0, 0.0)) * 0.25

    return float(np.clip(freshness_floor + freshness_uplift + urgency_pressure + stock_pressure, 0.0, 60.0))


def get_model_info() -> dict:
    """Возвращает информацию о текущей модели."""
    return {
        "model_loaded": _model is not None,
        "model_type": "LightGBM" if _model else None,
        "quantile_models": _model_low is not None and _model_high is not None,
        "data_source": _data_source,
        "known_categories": _known_categories,
        "metrics": _model_metrics,
    }


def explain_discount(request: DiscountPredictionRequest) -> dict:
    """Возвращает SHAP-объяснение для одного предсказания скидки.

    SHAP (SHapley Additive exPlanations) показывает вклад каждого признака
    в итоговое предсказание. Положительное значение — признак увеличивает скидку,
    отрицательное — уменьшает.

    Возвращает словарь:
      - prediction: финальная рекомендуемая скидка
      - base_value: средняя скидка по обучающим данным (baseline)
      - shap_values: {feature: shap_value} вклад каждого признака
      - feature_values: {feature: actual_value} фактические значения признаков
      - explanation: текстовое объяснение топ-3 факторов
    """
    import shap

    if _model is None:
        load_or_train_model()
    if _model is None:
        raise RuntimeError("Модель не обучена")

    today = date.today()
    is_holiday = _check_holiday_period(today.month, today.day)

    flower_cat = request.flower_category or "Unknown"
    cat_encoded = 0
    if _category_encoder is not None:
        known = set(_category_encoder.classes_)
        if flower_cat in known:
            cat_encoded = int(_category_encoder.transform([flower_cat])[0])
        else:
            cat_encoded = -1

    features_dict = {
        "freshness_pct": request.freshness_percentage,
        "temperature": request.temperature if request.temperature is not None else 4.0,
        "humidity": request.humidity if request.humidity is not None else 85.0,
        "day_of_week": today.weekday(),
        "month": today.month,
        "stock_quantity": float(request.stock_quantity if request.stock_quantity is not None else 10),
        "days_remaining": max(float(request.days_remaining or 0), 0.0),
        "is_holiday_period": is_holiday,
        "flower_category_encoded": float(cat_encoded),
    }

    feature_order = _get_feature_columns()
    features_array = np.array([[features_dict[col] for col in feature_order]], dtype=np.float64)

    explainer = shap.TreeExplainer(_model)
    shap_vals = explainer.shap_values(features_array)

    shap_dict = {col: round(float(shap_vals[0][i]), 3) for i, col in enumerate(feature_order)}
    base_value = round(float(explainer.expected_value), 2)

    prediction_result = predict_discount(request)
    final_discount = prediction_result.optimal_discount

    sorted_by_abs = sorted(shap_dict.items(), key=lambda x: abs(x[1]), reverse=True)
    top3 = sorted_by_abs[:3]

    feature_labels = {
        "freshness_pct": "свежесть",
        "temperature": "температура",
        "humidity": "влажность",
        "day_of_week": "день недели",
        "month": "месяц",
        "stock_quantity": "остаток на складе",
        "days_remaining": "дней до истечения",
        "is_holiday_period": "праздничный период",
        "flower_category_encoded": "категория цветка",
    }

    explanation_parts = []
    for feat, val in top3:
        label = feature_labels.get(feat, feat)
        direction = "увеличивает скидку" if val > 0 else "уменьшает скидку"
        explanation_parts.append(f"{label} ({direction} на {abs(val):.1f}%)")

    explanation = f"Скидка {final_discount}% (база {base_value:.1f}%). Главные факторы: " + "; ".join(explanation_parts)

    return {
        "prediction": final_discount,
        "base_value": base_value,
        "shap_values": shap_dict,
        "feature_values": {col: round(float(features_dict[col]), 3) for col in feature_order},
        "top_factors": [{"feature": f, "label": feature_labels.get(f, f), "shap_value": v} for f, v in top3],
        "explanation": explanation,
    }
