"""Тесты для единого модуля праздников.

Цель: гарантировать, что training-time (синтетика, mmdd) и serving-time (date)
дают одинаковую оценку праздничного веса для одной и той же даты — иначе мы
снова попадём в training/serving skew, ради устранения которого этот модуль и
создан.
"""
from datetime import date

from app.holidays import (
    HOLIDAY_MULTIPLIER_SCALE,
    HOLIDAY_WINDOWS,
    holiday_multiplier,
    holiday_weight,
    holiday_weight_mmdd,
    iter_holiday_dates,
)


def test_peak_holidays_have_max_weight():
    # Главные пики флористического спроса в РФ.
    assert holiday_weight(date(2025, 3, 8)) == 1.0
    assert holiday_weight(date(2025, 2, 14)) == 1.0


def test_off_season_day_has_zero_weight():
    assert holiday_weight(date(2025, 6, 15)) == 0.0
    assert holiday_weight(date(2025, 11, 5)) == 0.0


def test_mmdd_matches_date_version():
    # Эта согласованность критична: синтетика учится по (month, day),
    # инференс — по date.today(). Любое расхождение ломает skew.
    for d in iter_holiday_dates(2025):
        assert holiday_weight(d) == holiday_weight_mmdd(d.month, d.day), d


def test_multiplier_is_one_outside_windows():
    assert holiday_multiplier(date(2025, 6, 15)) == 1.0


def test_multiplier_is_bounded():
    # Никаких ×8 как раньше — иначе двойной буст поверх Holt-Winters.
    expected_max = 1.0 + HOLIDAY_MULTIPLIER_SCALE
    for d in iter_holiday_dates(2025):
        assert holiday_multiplier(d) <= expected_max + 1e-9, d


def test_windows_are_well_formed():
    for month, day_from, day_to, weight in HOLIDAY_WINDOWS:
        assert 1 <= month <= 12
        assert 1 <= day_from <= day_to <= 31
        assert 0.0 < weight <= 1.0
