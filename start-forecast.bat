@echo off
cd /d D:\lavanda\forecast-service
echo Starting Forecast Service...
call venv\Scripts\activate
call python -m uvicorn app.main:app --host 0.0.0.0 --port 8090 --reload
