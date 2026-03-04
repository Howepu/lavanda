# Python Forecast Service Skill

## Technology Stack

- **Python 3.11+**
- **FastAPI 0.115** with **Uvicorn** ASGI server
- **Pydantic 2.9** for request/response models
- **LightGBM** for ML-powered optimal discount prediction
- **statsmodels** (Holt-Winters exponential smoothing) for demand forecasting
- **pandas 2.2**, **numpy 1.26**, **scikit-learn 1.5**
- **httpx 0.27** for async HTTP calls to other services
- **python-dotenv** for environment configuration
- Dockerized via `docker-compose.yml`

## Project Structure

```
forecast-service/
  Dockerfile
  requirements.txt
  app/
    __init__.py
    main.py              # FastAPI application and routes
    config.py            # Environment-based configuration
    forecast_engine.py   # Holt-Winters demand forecasting
    pricing_engine.py    # LightGBM optimal discount prediction
    models.py            # Pydantic schemas for forecasting
    pricing_models.py    # Pydantic schemas for pricing/discount
  ml_models/             # Saved ML model files (.pkl, .txt)
```

## Configuration

Environment variables (from `.env` or Docker):

```env
ORDER_SERVICE_URL=http://localhost:8081/order-service
INVENTORY_SERVICE_URL=http://localhost:8082/inventory-service
# ... other service URLs
```

## ML Models

### Optimal Discount Prediction (LightGBM)

- **3 parallel models:** main regression + quantile (q10, q90) for 80% confidence interval
- **9 features:** freshness_pct, temperature, humidity, day_of_week, month, stock_quantity, days_remaining, is_holiday_period, flower_category_encoded
- Trained on freshness_calendar data from inventory-service (or synthetic 15K records)
- Model files saved in `ml_models/`

### Demand Forecasting (Holt-Winters)

- Uses exponential smoothing from statsmodels
- Forecasts future demand based on historical order data

## Code Patterns

### FastAPI Routes

```python
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api/forecast", tags=["Forecast"])

@router.get("/demand")
async def get_demand_forecast(period: int = 30):
    """Прогноз спроса на заданный период."""
    try:
        result = forecast_engine.predict(period)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

### Pydantic Models

```python
from pydantic import BaseModel, Field

class PricingRequest(BaseModel):
    flower_category: str = Field(..., description="Категория цветка")
    freshness_pct: float = Field(..., ge=0, le=100)
    stock_quantity: int = Field(..., ge=0)

class PricingResponse(BaseModel):
    optimal_discount: float
    confidence_lower: float
    confidence_upper: float
```

### HTTP Calls to Other Services

```python
import httpx
from app.config import settings

async def get_inventory_data():
    async with httpx.AsyncClient() as client:
        response = await client.get(f"{settings.INVENTORY_SERVICE_URL}/api/flowers")
        response.raise_for_status()
        return response.json()
```

## Conventions

- Docstrings and comments in **Russian**
- Use type hints for all function signatures
- Use Pydantic models for all request/response schemas
- Use `async def` for all route handlers
- Handle errors with `HTTPException` and appropriate status codes
- Add new dependencies to `requirements.txt`
- Model retraining endpoints should save updated models to `ml_models/`

## Running

```bash
# Development (standalone)
cd forecast-service
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8090 --reload

# Via Docker Compose (preferred)
docker-compose up forecast-service
```
