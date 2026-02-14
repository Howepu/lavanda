package com.omstu.bouquetservice.model;

/**
 * Статус собранного букета
 */
public enum BouquetStatus {
    PENDING,        // Ожидает сборки
    IN_PROGRESS,    // В процессе сборки
    ASSEMBLED,      // Собран
    QUALITY_CHECK,  // На проверке качества
    READY,          // Готов к выдаче
    DELIVERED,      // Выдан
    CANCELLED       // Отменен
}

