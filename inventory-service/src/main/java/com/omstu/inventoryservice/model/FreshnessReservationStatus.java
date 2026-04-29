package com.omstu.inventoryservice.model;

/**
 * Статус резерва партии.
 */
public enum FreshnessReservationStatus {
    ACTIVE,
    RELEASED,
    CONSUMED,
    WRITTEN_OFF,
    CANCELLED
}