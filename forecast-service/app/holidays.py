"""
Единый источник правды по российским праздничным периодам.

До этого модуля в проекте существовало три независимых представления:
- `forecast_engine.HOLIDAY_EFFECTS` — мультипликаторы для Holt-Winters.
- `pricing_engine._check_holiday_period` — бинарный/скорный признак для ML-скидок
  в inference.
- Inline-логика внутри генератора синтетических данных
  `pricing_engine._generate_training_data` — свой собственный набор праздничных
  месяцев и дней.

Несовпадение приводило к тому, что модель скидок училась на одном распределении
праздников, а в рантайме получала другое — это классическая training/serving skew.

Здесь собрана одна таблица праздничных окон. Все остальные модули обязаны
использовать функции из этого файла.

Окна закодированы как список кортежей `(month, day_from, day_to, weight)`, где
`weight` — «сила» окна в диапазоне 0..1. Для Holt-Winters это число
конвертируется в мультипликатор (`1 + weight * SALES_MULTIPLIER_SCALE`), для
pricing — используется напрямую как величина `is_holiday_period`.
"""

from datetime import date
from typing import Iterable

# Формат: (month, day_from, day_to, weight)
# weight=1.0 -> главный пик праздника (8 марта, 14 февраля)
# weight<1.0 -> хвост / предпраздник
HOLIDAY_WINDOWS: list[tuple[int, int, int, float]] = [
    # 14 февраля
    (2, 12, 12, 0.3),
    (2, 13, 13, 0.6),
    (2, 14, 14, 1.0),
    # 8 марта (основной пик цветочных продаж в РФ)
    (3, 5, 5, 0.4),
    (3, 6, 6, 0.7),
    (3, 7, 7, 0.9),
    (3, 8, 8, 1.0),
    # 1 сентября, День знаний
    (8, 30, 31, 0.3),
    (9, 1, 1, 0.7),
    # День учителя (первое воскресенье октября в среднем около 5 числа)
    (10, 1, 5, 0.5),
    # 9 мая
    (5, 7, 9, 0.4),
    # Новогодние / Рождество
    (12, 20, 31, 0.4),
    (1, 1, 7, 0.2),
]

# При масштабировании в мультипликатор Holt-Winters:
# multiplier = 1 + weight * HOLIDAY_MULTIPLIER_SCALE
# Историческая таблица из forecast_engine имела пики до ×8 для 8 марта;
# но модель уже учит сезонность из данных, поэтому мультипликатор должен быть
# консервативным и использоваться только как поправка, а не как основной сигнал.
HOLIDAY_MULTIPLIER_SCALE: float = 2.0


def holiday_weight(d: date) -> float:
    """Возвращает вес праздничного окна для конкретной даты (0..1)."""
    for month, day_from, day_to, weight in HOLIDAY_WINDOWS:
        if d.month == month and day_from <= d.day <= day_to:
            return weight
    return 0.0


def holiday_weight_mmdd(month: int, day: int) -> float:
    """Версия `holiday_weight`, когда объект date недоступен (например, при
    генерации синтетики)."""
    for m, day_from, day_to, weight in HOLIDAY_WINDOWS:
        if month == m and day_from <= day <= day_to:
            return weight
    return 0.0


def holiday_multiplier(d: date) -> float:
    """Мультипликатор для поправки продуктовой сезонности Holt-Winters.

    Возвращает 1.0 вне окон. В окнах — консервативно ограниченный коэффициент,
    чтобы не дублировать сезонность, которую модель уже выучила.
    """
    w = holiday_weight(d)
    if w <= 0.0:
        return 1.0
    return 1.0 + w * HOLIDAY_MULTIPLIER_SCALE


def iter_holiday_dates(year: int) -> Iterable[date]:
    """Генерирует конкретные даты всех праздничных окон внутри года."""
    for month, day_from, day_to, _ in HOLIDAY_WINDOWS:
        for day in range(day_from, day_to + 1):
            try:
                yield date(year, month, day)
            except ValueError:
                continue
