from typing import Optional

from pydantic import BaseModel, Field


class DiscountPredictionRequest(BaseModel):
    """Запрос на предсказание оптимальной скидки."""
    freshness_percentage: float = Field(..., ge=0, le=100, description="% свежести (0-100)")
    temperature: Optional[float] = Field(None, description="Температура хранения (°C)")
    humidity: Optional[float] = Field(None, description="Влажность хранения (%)")
    stock_quantity: Optional[int] = Field(None, ge=0, description="Остаток на складе (шт)")
    days_remaining: Optional[float] = Field(None, description="Дней до истечения срока (может быть < 0 для просроченных)")
    flower_id: Optional[int] = Field(None, description="ID цветка (для логирования)")
    flower_category: Optional[str] = Field(None, description="Категория цветка (роза, лилия...)")


class DiscountPredictionResponse(BaseModel):
    """Ответ с рекомендуемой скидкой от ML-модели."""
    optimal_discount: int = Field(..., ge=0, le=60, description="Рекомендуемая скидка (%)")
    confidence_low: int = Field(..., ge=0, description="Нижняя граница доверительного интервала")
    confidence_high: int = Field(..., le=60, description="Верхняя граница доверительного интервала")
    rule_based_discount: int = Field(..., description="Скидка по старым правилам (для сравнения)")
    model_name: str = Field(..., description="Название использованной модели")
    features_used: dict = Field(default_factory=dict, description="Фичи, переданные в модель")
    data_source: str = Field("synthetic", description="Источник обучающих данных: synthetic / real / mixed")


class ModelInfoResponse(BaseModel):
    """Информация о модели."""
    model_loaded: bool
    model_type: Optional[str] = None
    metrics: dict = Field(default_factory=dict)


class BatchDiscountRequest(BaseModel):
    """Пакетный запрос на предсказание скидок для нескольких товаров."""
    items: list[DiscountPredictionRequest]


class BatchDiscountResponse(BaseModel):
    """Пакетный ответ со скидками."""
    predictions: list[DiscountPredictionResponse]


class RetrainRequest(BaseModel):
    """Запрос на переобучение с выбором источника данных."""
    force_synthetic: bool = Field(False, description="Принудительно обучить на синтетике")
    min_real_samples: Optional[int] = Field(None, description="Мин. кол-во реальных записей (по умолч. из конфига)")
