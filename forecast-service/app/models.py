from pydantic import BaseModel
from typing import Optional
from datetime import date


class DailySales(BaseModel):
    date: date
    orderCount: int
    totalRevenue: float
    totalQuantity: Optional[float] = None


class ProductSales(BaseModel):
    date: date
    productId: int
    productName: str
    productType: str
    totalQuantity: float
    totalRevenue: float
    orderCount: int


class ForecastPoint(BaseModel):
    date: date
    predicted: float
    lower_bound: float
    upper_bound: float


class ForecastRequest(BaseModel):
    horizon_days: int = 30
    product_id: Optional[int] = None


class ForecastResponse(BaseModel):
    model_config = {"protected_namespaces": ()}

    product_id: Optional[int] = None
    product_name: Optional[str] = None
    metric: str
    model_used: str
    mae: Optional[float] = None
    rmse: Optional[float] = None
    historical: list[DailySales]
    forecast: list[ForecastPoint]


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
