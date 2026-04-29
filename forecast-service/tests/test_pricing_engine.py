"""Smoke-тесты для pricing_engine.

Покрытие сознательно неглубокое: цель — поймать регрессии бизнес-инвариантов,
которые проще всего ломаются при правках, а не верифицировать качество ML.

Ключевые инварианты, защищённые здесь:
- _rule_based_discount монотонно убывает по свежести;
- _adaptive_policy_floor неотрицательный, не превышает 60 и почти нулевой для
  здоровых партий (>70% свежести);
- soft-blend политика реально варьирует ответ по входу, а не выдаёт ту же
  лестницу, что и rule-based (это и был исходный баг);
- soft-blend веса корректно растут к 1 при свежести → 0 и стремятся к 0
  при свежести → 100.
"""
from __future__ import annotations

import math

import pytest

from app.pricing_engine import (
    _adaptive_policy_floor,
    _rule_based_discount,
    predict_discount,
)
from app.pricing_models import DiscountPredictionRequest


# ----- Чистые функции, без зависимости от обученной модели -----


def test_rule_based_monotonic_in_freshness():
    discounts = [_rule_based_discount(p) for p in (5, 25, 40, 60, 90)]
    assert discounts == sorted(discounts, reverse=True)


def test_policy_floor_in_bounds():
    for f in range(0, 101, 5):
        floor = _adaptive_policy_floor(f, days_remaining=5, stock_quantity=20)
        assert 0.0 <= floor <= 60.0


def test_policy_floor_negligible_for_healthy_batches():
    # Партия со свежестью >70% и запасом по сроку не должна получать заметный floor:
    # иначе он снова перекроет ML.
    floor = _adaptive_policy_floor(80.0, days_remaining=10, stock_quantity=10)
    assert floor < 5.0


def test_policy_floor_aggressive_for_critical_batches():
    floor = _adaptive_policy_floor(5.0, days_remaining=0, stock_quantity=30)
    assert floor >= 35.0


# ----- Интеграционные, требуют обученной модели -----


@pytest.fixture(scope="module", autouse=True)
def _ensure_model():
    """Заставляем pricing_engine обучиться один раз на синтетике, без сети."""
    from app.pricing_engine import train_model

    train_model(force_synthetic=True)


def _make_request(freshness: float, days_remaining: float = 5.0) -> DiscountPredictionRequest:
    return DiscountPredictionRequest(
        freshness_percentage=freshness,
        temperature=4.0,
        humidity=85.0,
        stock_quantity=20,
        days_remaining=days_remaining,
        flower_category="Роза",
    )


def test_predict_returns_bounded_discount():
    res = predict_discount(_make_request(50.0))
    assert 0 <= res.optimal_discount <= 60
    assert 0 <= res.confidence_low <= res.optimal_discount <= res.confidence_high <= 60


def test_predict_includes_blend_diagnostics():
    res = predict_discount(_make_request(50.0))
    used = res.features_used
    assert "raw_ml_prediction" in used
    assert "policy_floor" in used
    assert "floor_weight" in used
    assert used.get("pricing_policy") == "soft_blend"


def test_floor_weight_low_for_healthy_high_for_critical():
    healthy = predict_discount(_make_request(85.0, days_remaining=10.0))
    critical = predict_discount(_make_request(8.0, days_remaining=0.5))

    healthy_w = float(healthy.features_used["floor_weight"])
    critical_w = float(critical.features_used["floor_weight"])

    assert healthy_w < 0.1, f"healthy floor_weight={healthy_w} (ML должен доминировать)"
    assert critical_w > 0.85, f"critical floor_weight={critical_w} (floor должен страховать)"


def test_predict_varies_with_state_for_similar_freshness():
    """Главный регрессионный тест против исходного бага.

    Раньше из-за `max(ml, floor)` две похожие по свежести партии с разным
    стейтом выдавали одинаковый процент скидки. После soft-blend их ответы
    должны различаться хотя бы по диагностике, а в большинстве случаев и по
    итоговому проценту.
    """
    base = DiscountPredictionRequest(
        freshness_percentage=60.0,
        temperature=4.0,
        humidity=85.0,
        stock_quantity=15,
        days_remaining=6.0,
        flower_category="Роза",
    )
    warm_and_overstocked = DiscountPredictionRequest(
        freshness_percentage=60.0,
        temperature=12.0,
        humidity=70.0,
        stock_quantity=120,
        days_remaining=2.5,
        flower_category="Роза",
    )

    a = predict_discount(base)
    b = predict_discount(warm_and_overstocked)

    raw_a = float(a.features_used["raw_ml_prediction"])
    raw_b = float(b.features_used["raw_ml_prediction"])

    # ML должен реагировать на изменения операционного состояния партии.
    assert not math.isclose(raw_a, raw_b, abs_tol=0.5), (
        f"ML не различает партии: raw_a={raw_a}, raw_b={raw_b}"
    )
