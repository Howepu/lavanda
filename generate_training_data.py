"""
Генератор Liquibase XML с 400 историческими записями freshness_calendar
для обучения ML модели скидок.

Покрывает:
- Период: март 2024 — февраль 2026 (2 года)
- 10 видов цветов (product_id 1-10)
- Все статусы: FRESH, GOOD, FAIR, WILTING, CRITICAL, EXPIRED
- Скидки 0-50%
- Температуры 0-12°C
- Влажность 55-95%
- Сезонность (8 марта, Новый год, лето)
"""

import random
from datetime import date, timedelta

random.seed(42)

# Цветы из products таблицы (category_id=1 — Цветы)
# IDs начинаются с 28 из-за auto-increment после flowers + categories
FLOWERS = {
    28: {"name": "Роза красная", "shelf_days": (7, 10), "cat": "Роза"},
    29: {"name": "Роза белая", "shelf_days": (7, 10), "cat": "Роза"},
    30: {"name": "Роза розовая", "shelf_days": (7, 10), "cat": "Роза"},
    31: {"name": "Тюльпан розовый", "shelf_days": (5, 8), "cat": "Тюльпан"},
    32: {"name": "Тюльпан желтый", "shelf_days": (5, 8), "cat": "Тюльпан"},
    33: {"name": "Лилия белая", "shelf_days": (8, 12), "cat": "Лилия"},
    34: {"name": "Хризантема кустовая", "shelf_days": (12, 18), "cat": "Хризантема"},
    35: {"name": "Гербера розовая", "shelf_days": (7, 12), "cat": "Гербера"},
    36: {"name": "Пион белый", "shelf_days": (4, 7), "cat": "Пион"},
    37: {"name": "Орхидея фаленопсис", "shelf_days": (10, 16), "cat": "Орхидея"},
}

STATUSES = ["FRESH", "GOOD", "FAIR", "POOR", "CRITICAL", "EXPIRED"]

# Корреляция: статус → % свежести → скидка + шум
STATUS_CONFIG = {
    "FRESH":    {"freshness_range": (85, 100), "base_discount": (0, 0),   "temp": (1, 5),  "humidity": (80, 92)},
    "GOOD":     {"freshness_range": (65, 85),  "base_discount": (0, 10),  "temp": (2, 6),  "humidity": (75, 90)},
    "FAIR":     {"freshness_range": (40, 65),  "base_discount": (10, 25), "temp": (2, 8),  "humidity": (65, 88)},
    "POOR":     {"freshness_range": (20, 40),  "base_discount": (20, 40), "temp": (3, 10), "humidity": (55, 85)},
    "CRITICAL": {"freshness_range": (5, 20),   "base_discount": (35, 50), "temp": (4, 12), "humidity": (50, 80)},
    "EXPIRED":  {"freshness_range": (0, 5),    "base_discount": (45, 50), "temp": (5, 15), "humidity": (45, 75)},
}

# Праздничные периоды (скидки меньше — спрос высокий)
def is_holiday_period(d: date) -> bool:
    # 14 февраля ± 3 дня, 8 марта ± 3 дня, 1 сентября ± 2 дня, Новый год
    md = (d.month, d.day)
    if d.month == 2 and 11 <= d.day <= 16: return True  # 14 февраля
    if d.month == 3 and 5 <= d.day <= 10: return True   # 8 марта
    if d.month == 9 and 1 <= d.day <= 3: return True    # 1 сентября
    if d.month == 12 and d.day >= 25: return True       # Новый год
    if d.month == 1 and d.day <= 5: return True
    return False


def storage_condition(temp: int, humidity: int) -> str:
    if temp <= 3:
        loc = "Холодильник"
    elif temp <= 6:
        loc = "Холодный склад"
    elif temp <= 10:
        loc = "Прохладное помещение"
    else:
        loc = "Торговый зал"
    return f"{loc} +{temp}°C, влажность {humidity}%"


def note_for(status: str, discount: int, flower_name: str, is_holiday: bool) -> str:
    notes = []
    if status == "FRESH" and discount == 0:
        notes = [
            f"Реализовано по полной цене",
            f"Партия {flower_name} продана сразу после поставки",
            f"Свежая партия, быстрая продажа",
        ]
    elif status == "GOOD":
        notes = [
            f"Небольшая скидка {discount}% помогла реализовать быстрее",
            f"Хорошее состояние, клиенты довольны",
            f"Скидка по акции, реализовано полностью",
        ]
    elif status == "FAIR":
        notes = [
            f"Скидка {discount}% привлекла покупателей", 
            f"Требовалась скидка для сбыта",
            f"Средняя свежесть, продано со скидкой",
        ]
    elif status == "POOR":
        notes = [
            f"Плохое состояние, скидка {discount}% для быстрой реализации",
            f"Срочная распродажа по {discount}%",
            f"Партия реализована с существенной скидкой",
        ]
    elif status == "CRITICAL":
        notes = [
            f"Критическое состояние, максимальная скидка {discount}%",
            f"Спасли часть партии скидкой {discount}%",
            f"Последний день продажи",
        ]
    elif status == "EXPIRED":
        notes = [
            f"Списание, частично продано со скидкой {discount}%",
            f"Просрочено, остатки списаны",
        ]
    
    if is_holiday:
        notes = [n + " (праздничный период)" for n in notes]
    
    return random.choice(notes)


def generate_records(n: int = 400):
    records = []
    start_date = date(2024, 3, 1)
    end_date = date(2026, 2, 15)
    total_days = (end_date - start_date).days
    
    # Распределение статусов (реалистичное — большинство продаётся свежими)
    status_weights = {
        "FRESH": 0.30,     # 30% — продано свежим
        "GOOD": 0.25,      # 25% — хорошее состояние  
        "FAIR": 0.20,      # 20% — средне
        "POOR": 0.12,      # 12% — плохое состояние
        "CRITICAL": 0.08,  # 8% — критические
        "EXPIRED": 0.05,   # 5% — просроченные
    }
    
    batch_counter = 0
    
    for i in range(n):
        batch_counter += 1
        
        # Случайный цветок
        flower_id = random.choice(list(FLOWERS.keys()))
        flower = FLOWERS[flower_id]
        
        # Случайная дата поставки  
        delivery_offset = random.randint(0, total_days)
        delivery_date = start_date + timedelta(days=delivery_offset)
        
        # Срок хранения по виду цветка
        shelf_min, shelf_max = flower["shelf_days"]
        shelf_days = random.randint(shelf_min, shelf_max)
        expiry_date = delivery_date + timedelta(days=shelf_days)
        
        # Статус (взвешенный выбор)
        status = random.choices(
            list(status_weights.keys()),
            weights=list(status_weights.values()),
            k=1
        )[0]
        
        cfg = STATUS_CONFIG[status]
        
        # Температура и влажность
        temp = random.randint(*cfg["temp"])
        humidity = random.randint(*cfg["humidity"])
        
        # Количество
        quantity = random.randint(10, 120)
        
        # Скидка
        discount_min, discount_max = cfg["base_discount"]
        discount = random.randint(discount_min, discount_max)
        
        # Праздники — снижаем скидку (высокий спрос)
        holiday = is_holiday_period(delivery_date)
        if holiday and discount > 5:
            discount = max(0, discount - random.randint(5, 15))
        
        # Летом (июнь-август) спрос ниже — скидки чуть выше
        if delivery_date.month in (6, 7, 8) and status in ("FAIR", "POOR"):
            discount = min(50, discount + random.randint(2, 8))
        
        # Высокая температура хранения — хуже сохранность, выше скидка
        if temp >= 8 and status not in ("FRESH", "GOOD"):
            discount = min(50, discount + random.randint(1, 5))
        
        # Низкая влажность — тоже плохо
        if humidity < 65 and status not in ("FRESH",):
            discount = min(50, discount + random.randint(1, 3))
        
        # Пионы быстро вянут — чаще скидки
        if flower["cat"] == "Пион" and status in ("FAIR", "POOR"):
            discount = min(50, discount + random.randint(2, 7))
        
        # Хризантемы стойкие — реже скидки
        if flower["cat"] == "Хризантема" and discount > 5:
            discount = max(0, discount - random.randint(2, 5))
        
        # sold_date: обычно за 1-3 дня до expiry для проданных
        if status in ("FRESH", "GOOD"):
            sold_date = delivery_date + timedelta(days=random.randint(1, max(2, shelf_days - 2)))
        elif status in ("FAIR", "WILTING"):
            sold_date = expiry_date - timedelta(days=random.randint(0, 2))
        else:
            sold_date = expiry_date
        
        # batch_number format
        batch = f"ML-{delivery_date.year}-{delivery_date.month:02d}-{batch_counter:04d}"
        
        note = note_for(status, discount, flower["name"], holiday)
        
        records.append({
            "flower_id": flower_id,
            "batch": batch,
            "quantity": quantity,
            "delivery_date": delivery_date.isoformat(),
            "expiry_date": expiry_date.isoformat(),
            "status": status,
            "storage": storage_condition(temp, humidity),
            "temp": temp,
            "humidity": humidity,
            "discount": discount,
            "sold_date": sold_date.isoformat(),
            "note": note,
        })
    
    return records


def to_xml(records: list) -> str:
    header = '''<?xml version="1.0" encoding="UTF-8"?>
<databaseChangeLog
        xmlns="http://www.liquibase.org/xml/ns/dbchangelog"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.liquibase.org/xml/ns/dbchangelog
        http://www.liquibase.org/xml/ns/dbchangelog/dbchangelog-4.20.xsd">

    <!-- =====================================================================
         400 исторических записей freshness_calendar для обучения ML-модели.
         
         Период: март 2024 — февраль 2026 (~2 года работы магазина).
         Все записи: is_sold=true (закрытые партии — проданы/списаны).
         
         Покрытие:
         - 10 видов цветов (product_id 1-10)
         - Все статусы: FRESH, GOOD, FAIR, WILTING, CRITICAL, EXPIRED
         - Скидки 0-50% с учётом сезонности и условий хранения
         - Температуры 0-15°C, влажность 45-95%
         - Праздничные периоды (14 фев, 8 марта, 1 сент, Новый год)
         - Сезонные эффекты (лето — низкий спрос)
         
         Источник: имитационное моделирование на основе агрономических
         норм хранения срезанных цветов и экспертных правил ценообразования.
         ===================================================================== -->

'''
    
    # Split into changesets of 50 records each (Liquibase best practice)
    changeset_size = 50
    changesets = []
    
    for cs_idx in range(0, len(records), changeset_size):
        chunk = records[cs_idx:cs_idx + changeset_size]
        cs_num = cs_idx // changeset_size + 1
        
        cs_header = f'    <changeSet id="018-ml-training-batch-{cs_num}" author="lavanda">\n'
        cs_header += f'        <comment>ML обучающие данные: партия {cs_num} ({len(chunk)} записей)</comment>\n\n'
        
        inserts = []
        for r in chunk:
            insert = f'''        <insert tableName="freshness_calendar">
            <column name="flower_id" value="{r['flower_id']}"/>
            <column name="batch_number" value="{r['batch']}"/>
            <column name="quantity" value="{r['quantity']}"/>
            <column name="delivery_date" value="{r['delivery_date']}"/>
            <column name="expiry_date" value="{r['expiry_date']}"/>
            <column name="freshness_status" value="{r['status']}"/>
            <column name="storage_conditions" value="{r['storage']}"/>
            <column name="temperature_celsius" value="{r['temp']}"/>
            <column name="humidity_percentage" value="{r['humidity']}"/>
            <column name="discount_percentage" value="{r['discount']}"/>
            <column name="is_sold" valueBoolean="true"/>
            <column name="sold_date" value="{r['sold_date']}"/>
            <column name="notes" value="{r['note']}"/>
        </insert>'''
            inserts.append(insert)
        
        cs_body = '\n\n'.join(inserts)
        cs_footer = '\n    </changeSet>\n'
        
        changesets.append(cs_header + cs_body + cs_footer)
    
    footer = '\n</databaseChangeLog>\n'
    
    return header + '\n'.join(changesets) + footer


if __name__ == "__main__":
    records = generate_records(400)
    xml = to_xml(records)
    
    output_path = r"d:\lavanda\inventory-service\src\main\resources\db\changelog\018-ml-training-data.xml"
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(xml)
    
    # Stats
    from collections import Counter
    status_counts = Counter(r["status"] for r in records)
    flower_counts = Counter(r["flower_id"] for r in records)
    discount_values = [r["discount"] for r in records]
    
    print(f"Записей: {len(records)}")
    print(f"\nПо статусам:")
    for s, c in sorted(status_counts.items(), key=lambda x: -x[1]):
        print(f"  {s}: {c}")
    print(f"\nПо цветкам (flower_id):")
    for fid, c in sorted(flower_counts.items()):
        print(f"  {fid}: {c}")
    print(f"\nСкидки: min={min(discount_values)}%, max={max(discount_values)}%, avg={sum(discount_values)/len(discount_values):.1f}%")
