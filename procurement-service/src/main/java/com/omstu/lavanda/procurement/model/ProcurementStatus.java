package com.omstu.lavanda.procurement.model;

public enum ProcurementStatus {
    DRAFT,           // Черновик
    SENT,            // Отправлен поставщику
    CONFIRMED,       // Подтверждён поставщиком
    IN_DELIVERY,     // В доставке
    RECEIVED,        // Получен
    CANCELLED        // Отменён
}
