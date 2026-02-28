import logging
import pickle
from datetime import date, datetime
from pathlib import Path
from typing import Optional

import httpx
import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error
from sklearn.preprocessing import LabelEncoder

from app.config import INVENTORY_SERVICE_URL, MIN_REAL_SAMPLES
from app.pricing_models import DiscountPredictionRequest, DiscountPredictionResponse

logger = logging.getLogger(__name__)

MODEL_DIR = Path(__file__).parent.parent / "ml_models"
MODEL_PATH = MODEL_DIR / "discount_model.pkl"
MODEL_LOW_PATH = MODEL_DIR / "discount_model_q10.pkl"
MODEL_HIGH_PATH = MODEL_DIR / "discount_model_q90.pkl"
CATEGORY_ENCODER_PATH = MODEL_DIR / "category_encoder.pkl"

# Основная модель (median/mean) + квантильные для доверительных интервалов
_model: Optional[lgb.LGBMRegressor] = None
_model_low: Optional[lgb.LGBMRegressor] = None
_model_high: Optional[lgb.LGBMRegressor] = None
_category_encoder: Optional[LabelEncoder] = None
_model_metrics: dict = {}
_data_source: str = "unknown"

# Известные категории цветов (будет обновляться при обучении)
_known_categories: list[str] = []


# ======================== ГЕНЕРАЦИЯ СИНТЕТИЧЕСКИХ ДАННЫХ ========================

def _generate_training_data(n_samples: int = 15000) -> pd.DataFrame:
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
    rng = np.random.default_rng(42)

    # Генерируем фичи
    freshness_pct = rng.uniform(0, 100, n_samples)
    temperature = rng.normal(4, 3, n_samples).clip(-2, 15)
    humidity = rng.normal(85, 10, n_samples).clip(40, 100)
    day_of_week = rng.integers(0, 7, n_samples)
    month = rng.integers(1, 13, n_samples)
    stock_quantity = rng.integers(1, 200, n_samples)
    days_remaining = (freshness_pct / 100 * rng.uniform(5, 14, n_samples)).clip(0, 30)

    # Категории цветов с разными базовыми характеристиками
    categories = ["Роза", "Хризантема", "Лилия", "Тюльпан", "Гербера", "Гвоздика", "Пион", "Орхидея"]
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
    }

    # Праздничные периоды
    is_holiday = np.zeros(n_samples)
    for i in range(n_samples):
        m, d_week = month[i], day_of_week[i]
        if m == 2:
            is_holiday[i] = 1
        elif m == 3 and d_week < 3:
            is_holiday[i] = 1
        elif m == 9 and d_week < 2:
            is_holiday[i] = 0.7
        elif m == 12:
            is_holiday[i] = 0.5

    # === Моделируем оптимальную скидку (непрерывная функция, отличная от rule-based) ===
    # Используем сигмоиду вместо piecewise-linear, чтобы ML не повторял step-function правил
    # sigmoid(x) ≈ плавный переход от 0 до ~55% скидки по мере падения свежести
    base_discount = 57.0 / (1.0 + np.exp(0.08 * (freshness_pct - 35)))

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

    # Складской остаток — нелинейная зависимость
    stock_effect = np.log1p(np.maximum(stock_quantity.astype(float) - 30.0, 0.0)) * 1.2

    # Выходные — повышенный спрос, меньше скидка
    weekend_effect = np.where((day_of_week == 4) | (day_of_week == 5), -4.0, 0.0)
    weekend_effect = weekend_effect + np.where(day_of_week == 6, -2.5, 0.0)
    # Понедельник/вторник — низкий спрос
    weekend_effect = weekend_effect + np.where(day_of_week <= 1, 2.0, 0.0)

    # Сезонность — плавная синусоида + зимний эффект
    season_effect = 3.0 * np.sin(2 * np.pi * (month - 1) / 12.0) + np.where((month >= 11) | (month <= 2), 2.0, 0.0)

    # Срочность — экспоненциальная зависимость (не ступенчатая)
    urgency_effect = 15.0 * np.exp(-0.8 * days_remaining)

    # Взаимодействие фич: свежесть × остаток
    interaction_freshness_stock = np.where(
        (freshness_pct < 50) & (stock_quantity > 80),
        (50.0 - freshness_pct) * 0.1 * np.log1p(stock_quantity.astype(float) - 80.0),
        0.0
    )

    optimal_discount = (
        base_discount
        + cat_modifier
        + temp_penalty
        + humidity_penalty
        + holiday_effect
        + stock_effect
        + weekend_effect
        + season_effect
        + urgency_effect
        + interaction_freshness_stock
        + rng.normal(0, 4, n_samples)  # значительно больше шума
    )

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

    try:
        with httpx.Client(timeout=15.0) as client:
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
    df["flower_category"] = df["flower_category"].fillna("Unknown")

    # Считаем is_holiday_period по дате
    df["is_holiday_period"] = df.apply(
        lambda row: _check_holiday_period(
            int(row["month"]) if pd.notna(row.get("month")) else 1,
            15  # приближение — берём середину месяца для синтетики
        ), axis=1
    )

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
        synthetic_df = _generate_training_data(15000)
        df = pd.concat([real_df, synthetic_df], ignore_index=True)
        _data_source = "mixed"
        logger.info(
            "Обучение на СМЕШАННЫХ данных: %d реальных + %d синтетических = %d",
            len(real_df), len(synthetic_df), len(df),
        )
    else:
        df = _generate_training_data(15000)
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

    base_params = dict(
        n_estimators=300,
        max_depth=6,
        learning_rate=0.05,
        num_leaves=31,
        min_child_samples=20,
        subsample=0.8,
        colsample_bytree=0.8,
        reg_alpha=0.1,
        reg_lambda=0.1,
        random_state=42,
        verbose=-1,
    )

    # Основная модель (среднее)
    model = lgb.LGBMRegressor(**base_params)
    model.fit(X_train, y_train)

    # Квантильные модели для доверительного интервала
    model_low = lgb.LGBMRegressor(objective="quantile", alpha=0.1, **base_params)
    model_low.fit(X_train, y_train)

    model_high = lgb.LGBMRegressor(objective="quantile", alpha=0.9, **base_params)
    model_high.fit(X_train, y_train)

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
        "trained_at": datetime.now().isoformat(),
    }

    # Сохраняем все модели на диск
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    with open(MODEL_PATH, "wb") as f:
        pickle.dump(model, f)
    with open(MODEL_LOW_PATH, "wb") as f:
        pickle.dump(model_low, f)
    with open(MODEL_HIGH_PATH, "wb") as f:
        pickle.dump(model_high, f)
    if _category_encoder is not None:
        with open(CATEGORY_ENCODER_PATH, "wb") as f:
            pickle.dump(_category_encoder, f)

    logger.info(
        "Модели обучены. MAE=%.2f, RMSE=%.2f, source=%s, real_samples=%d",
        mae, rmse, _data_source, real_count,
    )
    return _model_metrics


def load_or_train_model() -> dict:
    """Загружает модели с диска или обучает новые."""
    global _model, _model_low, _model_high, _model_metrics, _category_encoder, _known_categories

    if _model is not None:
        return _model_metrics

    all_exist = MODEL_PATH.exists() and MODEL_LOW_PATH.exists() and MODEL_HIGH_PATH.exists()
    if all_exist:
        try:
            with open(MODEL_PATH, "rb") as f:
                _model = pickle.load(f)
            with open(MODEL_LOW_PATH, "rb") as f:
                _model_low = pickle.load(f)
            with open(MODEL_HIGH_PATH, "rb") as f:
                _model_high = pickle.load(f)
            if CATEGORY_ENCODER_PATH.exists():
                with open(CATEGORY_ENCODER_PATH, "rb") as f:
                    _category_encoder = pickle.load(f)
                    _known_categories = list(_category_encoder.classes_)
            logger.info("Все модели загружены с диска")
            _model_metrics = {"loaded_from": str(MODEL_DIR), "status": "loaded"}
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

    features_dict = {
        "freshness_pct": request.freshness_percentage,
        "temperature": request.temperature or 4,
        "humidity": request.humidity or 85,
        "day_of_week": today.weekday(),
        "month": today.month,
        "stock_quantity": request.stock_quantity or 10,
        "days_remaining": max(request.days_remaining or 0, 0),
        "is_holiday_period": is_holiday,
        "flower_category_encoded": cat_encoded,
    }

    features = pd.DataFrame([features_dict])

    prediction = _model.predict(features)[0]
    # Округляем до целого для итогового значения, но модель предсказывает непрерывно
    optimal_discount = int(np.clip(round(prediction), 0, 60))

    # Квантильный доверительный интервал
    if _model_low is not None and _model_high is not None:
        low_pred = int(np.clip(round(_model_low.predict(features)[0]), 0, 60))
        high_pred = int(np.clip(round(_model_high.predict(features)[0]), 0, 60))
        # Гарантируем разумный интервал
        if low_pred >= optimal_discount:
            low_pred = max(0, optimal_discount - 3)
        if high_pred <= optimal_discount:
            high_pred = min(60, optimal_discount + 3)
    else:
        low_pred = max(0, optimal_discount - 5)
        high_pred = min(60, optimal_discount + 5)

    rule_based = _rule_based_discount(request.freshness_percentage)

    return DiscountPredictionResponse(
        optimal_discount=optimal_discount,
        confidence_low=low_pred,
        confidence_high=high_pred,
        rule_based_discount=rule_based,
        model_name="LightGBM",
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
        },
        data_source=_data_source,
    )


# ======================== ВСПОМОГАТЕЛЬНЫЕ ========================

def _check_holiday_period(month: int, day: int) -> float:
    """Проверяет, попадает ли дата в праздничный период."""
    if month == 2 and 10 <= day <= 14:
        return 1.0
    if month == 3 and 1 <= day <= 8:
        return 1.0
    if month == 8 and day >= 28 or month == 9 and day <= 2:
        return 0.7
    if month == 10 and 1 <= day <= 5:
        return 0.5
    if month == 12 and day >= 20:
        return 0.5
    if month == 5 and 7 <= day <= 9:
        return 0.4
    return 0.0


def _rule_based_discount(freshness_pct: float) -> int:
    """Старые захардкоженные правила для сравнения."""
    if freshness_pct <= 10:
        return 50
    elif freshness_pct <= 30:
        return 30
    elif freshness_pct <= 50:
        return 20
    elif freshness_pct <= 70:
        return 10
    return 0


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
