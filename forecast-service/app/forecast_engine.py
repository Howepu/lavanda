import logging
from datetime import date, timedelta
from typing import Optional

import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing

from app.holidays import holiday_multiplier
from app.models import ForecastPoint

logger = logging.getLogger(__name__)


def prepare_dataframe(dates: list[date], values: list[float]) -> pd.DataFrame:
    """Подготовка DataFrame с дневным индексом, заполнение пропусков нулями."""
    df = pd.DataFrame({"ds": pd.to_datetime(dates), "y": values})
    df = df.sort_values("ds").reset_index(drop=True)

    full_range = pd.date_range(start=df["ds"].min(), end=df["ds"].max(), freq="D")
    df = df.set_index("ds").reindex(full_range, fill_value=0).reset_index()
    df.columns = ["ds", "y"]

    return df


def _apply_holiday_adjustment(forecast_dates: list[date], predictions: list[float]) -> list[float]:
    """Корректирует прогноз с учётом праздников.

    Holt-Winters сам выучивает недельную и часть годовой сезонности из истории,
    поэтому здесь мы только мягко поправляем редкие пиковые окна (8 марта,
    14 февраля и т.п.). Раньше тут стоял жёсткий мультипликатор до ×8, который
    давал двойной буст поверх уже обученной сезонности — это завышало прогноз.
    Теперь источник правды — `app.holidays`, и масштаб ограничен консервативно.
    """
    return [pred * holiday_multiplier(d) for d, pred in zip(forecast_dates, predictions)]


def run_forecast(
    dates: list[date],
    values: list[float],
    horizon_days: int = 30,
    metric_name: str = "order_count",
) -> tuple[list[ForecastPoint], Optional[float], Optional[float], str]:
    """
    Запускает прогнозирование с помощью Holt-Winters (Exponential Smoothing).

    Возвращает: (forecast_points, mae, rmse, model_name)
    """
    df = prepare_dataframe(dates, values)

    if len(df) < 14:
        logger.warning("Недостаточно данных для прогнозирования: %d точек", len(df))
        return _fallback_forecast(df, horizon_days)

    # Определяем сезонный период (7 дней = неделя)
    seasonal_period = 7
    full_series = df["y"].values

    model_name = "HoltWinters"
    mae_val = None
    rmse_val = None

    try:
        # Обучаем модель ОДИН раз на всех данных. Раньше мы делали два fit:
        # один на train для метрик и один на full для прогноза — для ряда в
        # 540 точек это удваивало время отклика почти без пользы. Метрики
        # теперь считаем через in-sample residuals full-модели, что достаточно
        # для грубой оценки качества для UI.
        if len(full_series) > 2 * seasonal_period:
            model_full = ExponentialSmoothing(
                full_series,
                trend="add",
                seasonal="add",
                seasonal_periods=seasonal_period,
                initialization_method="estimated",
            ).fit(optimized=True)
        else:
            # Без сезонности если мало данных
            model_full = ExponentialSmoothing(
                full_series,
                trend="add",
                seasonal=None,
                initialization_method="estimated",
            ).fit(optimized=True)
            model_name = "ExponentialSmoothing"

        # Прогноз
        raw_forecast = model_full.forecast(horizon_days)
        raw_forecast = np.maximum(raw_forecast, 0)

        # Метрики по in-sample residuals. Это не holdout-валидация, но для
        # грубого отображения «насколько модель попадает в историю» хватает.
        residuals = full_series - model_full.fittedvalues
        std_resid = float(np.std(residuals))
        mae_val = round(float(np.mean(np.abs(residuals))), 2)
        rmse_val = round(float(np.sqrt(np.mean(residuals ** 2))), 2)
        logger.info("Метрика %s — MAE: %.2f, RMSE: %.2f", metric_name, mae_val, rmse_val)

        z_90 = 1.645  # z-score для 90% интервала

    except Exception as e:
        logger.error("Ошибка обучения Holt-Winters: %s", e)
        return _fallback_forecast(df, horizon_days)

    # Формируем точки прогноза
    last_date = df["ds"].max().date()
    forecast_dates = [last_date + timedelta(days=i + 1) for i in range(horizon_days)]

    # Применяем праздничную корректировку
    adjusted = _apply_holiday_adjustment(forecast_dates, raw_forecast.tolist())

    forecast_points = []
    for i, d in enumerate(forecast_dates):
        pred = adjusted[i]
        # Увеличиваем неопределённость с горизонтом
        uncertainty = std_resid * z_90 * (1 + 0.02 * i)
        forecast_points.append(
            ForecastPoint(
                date=d,
                predicted=round(max(0, pred), 2),
                lower_bound=round(max(0, pred - uncertainty), 2),
                upper_bound=round(max(0, pred + uncertainty), 2),
            )
        )

    return forecast_points, mae_val, rmse_val, model_name


def _fallback_forecast(
    df: pd.DataFrame, horizon_days: int
) -> tuple[list[ForecastPoint], Optional[float], Optional[float], str]:
    """Простой fallback-прогноз на основе скользящего среднего."""
    logger.info("Используем fallback-прогноз (скользящее среднее)")

    if len(df) == 0:
        return [], None, None, "MovingAverage(fallback)"

    window = min(7, len(df))
    avg = float(df["y"].tail(window).mean())
    std = float(df["y"].tail(window).std()) if window > 1 else avg * 0.2

    last_date = df["ds"].max().date()
    points = []
    for i in range(1, horizon_days + 1):
        d = last_date + timedelta(days=i)
        points.append(
            ForecastPoint(
                date=d,
                predicted=round(max(0, avg), 2),
                lower_bound=round(max(0, avg - 1.5 * std), 2),
                upper_bound=round(max(0, avg + 1.5 * std), 2),
            )
        )

    return points, None, None, "MovingAverage(fallback)"
