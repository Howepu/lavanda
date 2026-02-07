package com.omstu.lavanda.employee.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * Перечисление статусов сотрудника в LAVANDA
 */
@Getter
@RequiredArgsConstructor
public enum EmployeeStatus {
    
    ACTIVE("Активен", "Сотрудник на рабочем месте"),
    ON_VACATION("В отпуске", "Сотрудник в отпуске"),
    SICK_LEAVE("На больничном", "Сотрудник на больничном"),
    MATERNITY_LEAVE("Декретный отпуск", "Сотрудник в декретном отпуске"),
    TERMINATED("Уволен", "Сотрудник уволен");

    private final String displayName;
    private final String description;
}
