import os
from dotenv import load_dotenv

load_dotenv()

ORDER_SERVICE_URL = os.getenv(
    "ORDER_SERVICE_URL",
    "http://localhost:8081/order-service"
)

INVENTORY_SERVICE_URL = os.getenv(
    "INVENTORY_SERVICE_URL",
    "http://localhost:8082/inventory-service"
)

FORECAST_HORIZON_DAYS = int(os.getenv("FORECAST_HORIZON_DAYS", "30"))

# Минимальное количество реальных записей для обучения на real data
MIN_REAL_SAMPLES = int(os.getenv("MIN_REAL_SAMPLES", "50"))

HOST = os.getenv("FORECAST_HOST", "0.0.0.0")
PORT = int(os.getenv("FORECAST_PORT", "8090"))
