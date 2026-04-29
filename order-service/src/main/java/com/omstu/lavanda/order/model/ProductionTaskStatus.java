package com.omstu.lavanda.order.model;

/**
 * Статус производственного задания.
 */
public enum ProductionTaskStatus {
    PENDING,
    ASSIGNED,
    IN_PROGRESS,
    READY,
    COMPLETED,
    CANCELLED
}