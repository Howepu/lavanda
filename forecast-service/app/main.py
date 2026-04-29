import asyncio
import logging
from contextlib import asynccontextmanager
from datetime import date, timedelta

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config import ORDER_SERVICE_URL, FORECAST_HORIZON_DAYS, HOST, PORT
from app.forecast_engine import run_forecast
from app.models import (
    DailySales,
    ForecastRequest,
    ForecastResponse,
    HealthResponse,
    ProductSales,
)
from app.pricing_engine import load_or_train_model, predict_discount, train_model, get_model_info, explain_discount
from app.pricing_models import (
    DiscountPredictionRequest,
    DiscountPredictionResponse,
    BatchDiscountRequest,
    BatchDiscountResponse,
    ModelInfoResponse,
    RetrainRequest,
)
from apscheduler.schedulers.asyncio import AsyncIOScheduler

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
)
logger = logging.getLogger(__name__)

http_client: httpx.AsyncClient | None = None
_scheduler: AsyncIOScheduler | None = None


def _bootstrap_pricing_model() -> None:
    """Синхронная подгрузка / обучение ML-модели в фоне.

    Вынесено в отдельную функцию, чтобы в `lifespan` запускать через
    `asyncio.to_thread` и не блокировать старт HTTP-сервера, пока модель
    переобучается (особенно если retrain ходит в inventory-service по сети)."""
    try:
        metrics = load_or_train_model()
        logger.info("Pricing model ready: %s", metrics)
    except Exception as e:
        logger.error("Failed to load pricing model: %s", e, exc_info=True)


def _scheduled_retrain() -> None:
    """Еженедельный фоновый retrain ML-модели скидок.

    Запускается APScheduler-ом каждое воскресенье в 03:00.
    Пытается использовать реальные данные из inventory-service;
    при недостатке — смешивает с синтетикой.
    """
    logger.info("[Scheduler] Запуск планового переобучения ML-модели скидок")
    try:
        metrics = train_model()
        logger.info(
            "[Scheduler] Переобучение завершено. MAE=%.2f, source=%s, real_samples=%d",
            metrics.get("mae", -1),
            metrics.get("data_source", "?"),
            metrics.get("real_samples", 0),
        )
    except Exception as e:
        logger.error("[Scheduler] Ошибка планового переобучения: %s", e, exc_info=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    global http_client, _scheduler
    http_client = httpx.AsyncClient(timeout=30.0)
    logger.info("Forecast service started. Order service URL: %s", ORDER_SERVICE_URL)

    # Запускаем bootstrap модели в фоне, чтобы /health и /api/forecast/* стали
    # доступны сразу. Первый /api/pricing/predict дождётся инициализации внутри
    # `predict_discount` (там есть lazy-загрузка через `load_or_train_model`).
    bootstrap_task = asyncio.create_task(asyncio.to_thread(_bootstrap_pricing_model))

    # Планировщик: еженедельный retrain каждое воскресенье в 03:00
    _scheduler = AsyncIOScheduler()
    _scheduler.add_job(
        asyncio.to_thread,
        trigger="cron",
        day_of_week="sun",
        hour=3,
        minute=0,
        args=[_scheduled_retrain],
        id="weekly_retrain",
        name="Weekly ML retrain",
        replace_existing=True,
        misfire_grace_time=3600,
    )
    _scheduler.start()
    logger.info("[Scheduler] Запущен. Следующий плановый retrain: воскресенье 03:00")

    try:
        yield
    finally:
        if not bootstrap_task.done():
            bootstrap_task.cancel()
        if _scheduler and _scheduler.running:
            _scheduler.shutdown(wait=False)
        await http_client.aclose()
        logger.info("Forecast service stopped.")


app = FastAPI(
    title="LAVANDA Forecast Service",
    description="Микросервис прогнозирования спроса и ML-ценообразования для LAVANDA. "
                "Holt-Winters для прогнозов, LightGBM для оптимальных скидок.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def fetch_daily_sales(start_date: date, end_date: date) -> list[DailySales]:
    """Загружает агрегированные дневные продажи из order-service."""
    url = f"{ORDER_SERVICE_URL}/api/forecast/daily-sales"
    params = {"startDate": start_date.isoformat(), "endDate": end_date.isoformat()}

    logger.info("Fetching daily sales from %s", url)
    resp = await http_client.get(url, params=params)
    resp.raise_for_status()

    return [DailySales(**item) for item in resp.json()]


async def fetch_product_sales(
    start_date: date, end_date: date, product_id: int | None = None
) -> list[ProductSales]:
    """Загружает дневные продажи по товарам из order-service."""
    url = f"{ORDER_SERVICE_URL}/api/forecast/product-sales"
    params = {"startDate": start_date.isoformat(), "endDate": end_date.isoformat()}
    if product_id is not None:
        params["productId"] = product_id

    logger.info("Fetching product sales from %s", url)
    resp = await http_client.get(url, params=params)
    resp.raise_for_status()

    return [ProductSales(**item) for item in resp.json()]


@app.get("/health", response_model=HealthResponse)
async def health():
    return HealthResponse(
        status="UP",
        service="forecast-service",
        version="1.0.0",
    )


@app.post("/api/forecast/orders", response_model=ForecastResponse)
async def forecast_orders(request: ForecastRequest | None = None):
    """
    Прогнозирование общего количества заказов в день.

    Загружает историю из order-service и строит прогноз на указанный горизонт.
    """
    horizon = request.horizon_days if request else FORECAST_HORIZON_DAYS

    end_date = date.today()
    start_date = end_date - timedelta(days=540)  # ~18 месяцев

    try:
        daily_sales = await fetch_daily_sales(start_date, end_date)
    except httpx.HTTPError as e:
        logger.error("Ошибка загрузки данных из order-service: %s", e)
        raise HTTPException(
            status_code=502,
            detail=f"Не удалось загрузить данные из order-service: {e}",
        )

    if not daily_sales:
        raise HTTPException(status_code=404, detail="Нет данных о продажах")

    dates = [s.date for s in daily_sales]
    values = [float(s.orderCount) for s in daily_sales]

    forecast_points, mae, rmse, model_name = run_forecast(
        dates, values, horizon, "order_count"
    )

    return ForecastResponse(
        metric="order_count",
        model_used=model_name,
        mae=mae,
        rmse=rmse,
        historical=daily_sales,
        forecast=forecast_points,
    )


@app.post("/api/forecast/revenue", response_model=ForecastResponse)
async def forecast_revenue(request: ForecastRequest | None = None):
    """
    Прогнозирование дневной выручки.
    """
    horizon = request.horizon_days if request else FORECAST_HORIZON_DAYS

    end_date = date.today()
    start_date = end_date - timedelta(days=540)

    try:
        daily_sales = await fetch_daily_sales(start_date, end_date)
    except httpx.HTTPError as e:
        logger.error("Ошибка загрузки данных: %s", e)
        raise HTTPException(status_code=502, detail=str(e))

    if not daily_sales:
        raise HTTPException(status_code=404, detail="Нет данных о продажах")

    dates = [s.date for s in daily_sales]
    values = [float(s.totalRevenue) for s in daily_sales]

    forecast_points, mae, rmse, model_name = run_forecast(
        dates, values, horizon, "revenue"
    )

    return ForecastResponse(
        metric="revenue",
        model_used=model_name,
        mae=mae,
        rmse=rmse,
        historical=daily_sales,
        forecast=forecast_points,
    )


@app.post("/api/forecast/product", response_model=ForecastResponse)
async def forecast_product(request: ForecastRequest):
    """
    Прогнозирование спроса на конкретный товар (количество).

    Требуется указать product_id в запросе.
    """
    if request.product_id is None:
        raise HTTPException(
            status_code=400, detail="product_id обязателен для прогноза по товару"
        )

    horizon = request.horizon_days

    end_date = date.today()
    start_date = end_date - timedelta(days=540)

    try:
        product_sales = await fetch_product_sales(
            start_date, end_date, request.product_id
        )
    except httpx.HTTPError as e:
        logger.error("Ошибка загрузки данных: %s", e)
        raise HTTPException(status_code=502, detail=str(e))

    if not product_sales:
        raise HTTPException(
            status_code=404,
            detail=f"Нет данных о продажах для товара {request.product_id}",
        )

    product_name = product_sales[0].productName

    dates = [s.date for s in product_sales]
    values = [float(s.totalQuantity) for s in product_sales]

    forecast_points, mae, rmse, model_name = run_forecast(
        dates, values, horizon, f"product_{request.product_id}_quantity"
    )

    # Формируем historical в формате DailySales
    historical = [
        DailySales(
            date=s.date,
            orderCount=s.orderCount,
            totalRevenue=s.totalRevenue,
            totalQuantity=s.totalQuantity,
        )
        for s in product_sales
    ]

    return ForecastResponse(
        product_id=request.product_id,
        product_name=product_name,
        metric="product_quantity",
        model_used=model_name,
        mae=mae,
        rmse=rmse,
        historical=historical,
        forecast=forecast_points,
    )


@app.get("/api/forecast/products")
async def list_forecastable_products():
    """
    Список товаров (цветов), по которым доступен прогноз.
    """
    end_date = date.today()
    start_date = end_date - timedelta(days=540)

    url = f"{ORDER_SERVICE_URL}/api/forecast/sold-products"
    params = {"startDate": start_date.isoformat(), "endDate": end_date.isoformat()}

    try:
        resp = await http_client.get(url, params=params)
        resp.raise_for_status()
        return resp.json()
    except httpx.HTTPError as e:
        logger.error("Ошибка загрузки списка товаров: %s", e)
        raise HTTPException(status_code=502, detail=str(e))


# === Pricing ML endpoints ===

@app.post("/api/pricing/predict")
async def predict_optimal_discount(request: DiscountPredictionRequest):
    """
    Предсказание оптимальной скидки для товара на основе ML-модели (LightGBM).

    Учитывает: свежесть, температуру, влажность, день недели, сезон, остаток, праздники.
    """
    try:
        result = predict_discount(request)
        # DEBUG-level: полное логирование каждого запроса бьёт по latency при
        # пакетной нагрузке. Если надо — поднимите уровень логгера до DEBUG.
        logger.debug(
            "Discount prediction: freshness=%.1f%% → optimal=%d%% (rule-based=%d%%)",
            request.freshness_percentage, result.optimal_discount, result.rule_based_discount,
        )
        return result.model_dump()
    except Exception as e:
        logger.error("Ошибка предсказания скидки: %s", e, exc_info=True)
        raise HTTPException(status_code=500, detail=f"Ошибка ML-модели: {e}")


@app.post("/api/pricing/predict-batch", response_model=BatchDiscountResponse)
async def predict_batch_discounts(request: BatchDiscountRequest):
    """
    Пакетное предсказание скидок для нескольких товаров.
    """
    try:
        predictions = [predict_discount(item) for item in request.items]
        return BatchDiscountResponse(predictions=predictions)
    except Exception as e:
        logger.error("Ошибка пакетного предсказания: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/pricing/retrain")
async def retrain_pricing_model(request: RetrainRequest | None = None):
    """
    Переобучает ML-модель ценообразования.

    Логика выбора данных:
    - По умолчанию: пытается загрузить реальные данные из inventory-service.
      Если реальных >= MIN_REAL_SAMPLES — обучается только на них.
      Если реальных < MIN_REAL_SAMPLES, но > 0 — смешивает с синтетикой.
      Если реальных нет — чистая синтетика.
    - force_synthetic=true: принудительно обучает на синтетических данных.
    - min_real_samples: переопределяет порог.
    """
    try:
        force = request.force_synthetic if request else False
        min_samples = request.min_real_samples if request else None
        metrics = train_model(force_synthetic=force, min_real_samples=min_samples)
        return {"status": "retrained", "metrics": metrics}
    except Exception as e:
        logger.error("Ошибка переобучения модели: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/pricing/model-info", response_model=ModelInfoResponse)
async def pricing_model_info():
    """
    Информация о текущей ML-модели ценообразования.
    """
    return ModelInfoResponse(**get_model_info())


@app.post("/api/pricing/explain")
async def explain_optimal_discount(request: DiscountPredictionRequest):
    """
    SHAP-объяснение предсказания скидки.

    Возвращает вклад каждого признака в итоговую скидку:
    - base_value: средняя скидка по обучающей выборке (baseline)
    - shap_values: {признак: вклад_в_%}, положительный = увеличивает скидку
    - top_factors: топ-3 фактора, влияющих на решение
    - explanation: текстовое объяснение на русском

    Полезно для демонстрации работы ML на защите.
    """
    try:
        result = await asyncio.to_thread(explain_discount, request)
        return result
    except Exception as e:
        logger.error("Ошибка SHAP-объяснения: %s", e, exc_info=True)
        raise HTTPException(status_code=500, detail=f"Ошибка SHAP: {e}")


@app.get("/api/pricing/scheduler/status")
async def scheduler_status():
    """
    Статус планировщика автоматического переобучения.
    """
    if _scheduler is None:
        return {"running": False, "jobs": []}

    jobs = []
    for job in _scheduler.get_jobs():
        next_run = job.next_run_time
        jobs.append({
            "id": job.id,
            "name": job.name,
            "next_run": next_run.isoformat() if next_run else None,
        })
    return {"running": _scheduler.running, "jobs": jobs}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=HOST, port=PORT, reload=True)
