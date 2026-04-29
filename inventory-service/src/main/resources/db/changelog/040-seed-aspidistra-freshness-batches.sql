--liquibase formatted sql
--changeset inventory-service:040-seed-aspidistra-freshness-batches
--comment: Добавление дополнительных активных партий свежести для Аспидистры

WITH aspidistra AS (
    SELECT id
    FROM products
    WHERE article_number = 'GR-A-001'
    ORDER BY id
    LIMIT 1
), seed_batches (
    batch_number,
    quantity,
    delivery_offset_days,
    expiry_offset_days,
    freshness_status,
    temperature_celsius,
    humidity_percentage,
    discount_percentage,
    notes
) AS (
    VALUES
        ('ASP-2026-01', 65, -2, 24, 'FRESH', 5, 72, 0, 'Поставка аспидистры, камера C3'),
        ('ASP-2026-02', 58, -4, 21, 'FRESH', 5, 70, 0, 'Импортная партия, длинный лист'),
        ('ASP-2026-03', 47, -7, 19, 'GOOD', 6, 68, 0, 'Стабильное качество листа'),
        ('ASP-2026-04', 38, -10, 17, 'GOOD', 6, 68, 5, 'Рекомендуется для микс-композиций'),
        ('ASP-2026-05', 29, -13, 15, 'FAIR', 6, 66, 10, 'Частично под уценку'),
        ('ASP-2026-06', 22, -16, 13, 'FAIR', 7, 65, 15, 'Остаток партии, допустимая свежесть'),
        ('ASP-2026-07', 16, -19, 10, 'POOR', 7, 64, 20, 'Реализация с повышенной скидкой')
)
INSERT INTO freshness_calendar (
    flower_id,
    batch_number,
    quantity,
    received_quantity,
    consumed_quantity,
    written_off_quantity,
    reserved_quantity,
    delivery_date,
    expiry_date,
    freshness_status,
    lifecycle_status,
    storage_conditions,
    temperature_celsius,
    humidity_percentage,
    discount_percentage,
    is_sold,
    notes
)
SELECT
    a.id,
    s.batch_number,
    s.quantity,
    s.quantity,
    0,
    0,
    0,
    CURRENT_DATE + s.delivery_offset_days,
    CURRENT_DATE + s.expiry_offset_days,
    s.freshness_status,
    'RECEIVED',
    'Хранить при +5..+7°C, вертикально',
    s.temperature_celsius,
    s.humidity_percentage,
    s.discount_percentage,
    false,
    s.notes
FROM seed_batches s
CROSS JOIN aspidistra a
WHERE NOT EXISTS (
    SELECT 1
    FROM freshness_calendar fc
    WHERE fc.batch_number = s.batch_number
);

UPDATE products p
SET quantity = COALESCE(t.total_qty, 0)
FROM (
    SELECT flower_id,
           SUM(CASE WHEN quantity > COALESCE(reserved_quantity, 0) THEN quantity - COALESCE(reserved_quantity, 0) ELSE 0 END) AS total_qty
    FROM freshness_calendar
    WHERE is_sold = false
      AND flower_id IN (SELECT id FROM products WHERE article_number = 'GR-A-001')
    GROUP BY flower_id
) t
WHERE p.id = t.flower_id;
