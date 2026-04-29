package com.omstu.inventoryservice.model;

/**
 * Стадия жизненного цикла партии на складе.
 */
public enum BatchLifecycleStatus {
    RECEIVED,
    PARTIALLY_CONSUMED,
    PARTIALLY_WRITTEN_OFF,
    CONSUMED,
    WRITTEN_OFF,
    EXPIRED
}