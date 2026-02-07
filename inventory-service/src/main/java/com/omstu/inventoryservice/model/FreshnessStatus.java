package com.omstu.inventoryservice.model;

public enum FreshnessStatus {
    FRESH,      // 0-2 дня (80-100% свежести)
    GOOD,       // 3-4 дня (50-80% свежести)
    FAIR,       // 5-6 дней (30-50% свежести)
    POOR,       // 7-8 дней (10-30% свежести)
    CRITICAL,   // 9+ дней (0-10% свежести)
    EXPIRED     // истек срок годности
}
