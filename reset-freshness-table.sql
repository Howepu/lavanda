DROP TABLE IF EXISTS freshness_calendar CASCADE;
DELETE FROM databasechangelog WHERE id IN ('003-create-freshness-calendar-table', '014-insert-freshness-calendar-sample-data');
