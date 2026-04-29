--liquibase formatted sql
--changeset inventory-service:034-add-eustoma-to-products
--comment: Добавление эустомы в таблицу products для использования в букетах

INSERT INTO products (
    dtype,
    name,
    article_number,
    category_id,
    price,
    quantity,
    status,
    description,
    measurement_unit,
    season,
    freshness_days,
    min_stock,
    is_seasonal
) VALUES
    ('FloristicProduct', 'Эустома белая', 'FL-EU-001', 1, 180.00, 45, 'AVAILABLE', 'Элегантная белая эустома для букетов', 'PIECE', 'ALL_YEAR', 7, 20, false),
    ('FloristicProduct', 'Эустома розовая', 'FL-EU-002', 1, 185.00, 35, 'AVAILABLE', 'Нежная розовая эустома для романтичных букетов', 'PIECE', 'ALL_YEAR', 7, 15, false),
    ('FloristicProduct', 'Эустома фиолетовая', 'FL-EU-003', 1, 190.00, 25, 'LOW_STOCK', 'Яркая фиолетовая эустома для контрастных композиций', 'PIECE', 'ALL_YEAR', 7, 20, false)
ON CONFLICT (article_number)
DO UPDATE SET
    dtype = EXCLUDED.dtype,
    name = EXCLUDED.name,
    category_id = EXCLUDED.category_id,
    price = EXCLUDED.price,
    status = products.status,
    description = EXCLUDED.description,
    measurement_unit = COALESCE(products.measurement_unit, EXCLUDED.measurement_unit),
    season = COALESCE(products.season, EXCLUDED.season),
    freshness_days = COALESCE(products.freshness_days, EXCLUDED.freshness_days),
    min_stock = COALESCE(products.min_stock, EXCLUDED.min_stock),
    is_seasonal = COALESCE(products.is_seasonal, EXCLUDED.is_seasonal);
