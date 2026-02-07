package com.omstu.lavanda.employee.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * Перечисление отделов в цветочной мастерской LAVANDA
 */
@Getter
@RequiredArgsConstructor
public enum Department {
    
    PRODUCTION("Производство", "Отдел создания букетов и флористики"),
    DELIVERY("Доставка", "Отдел доставки заказов"),
    SALES("Продажи", "Отдел продаж и работы с клиентами"),
    MANAGEMENT("Управление", "Административный отдел"),
    FINANCE("Финансы", "Финансовый отдел");

    private final String displayName;
    private final String description;
}
