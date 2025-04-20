package com.omstu.lavanda.employee.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum VacationType {

    PAID("Оплачиваемый отпуск", "Ежегодный оплачиваемый отпуск"),
    UNPAID("Без сохранения з/п", "Отпуск за свой счёт"),
    SICK("Больничный", "По временной нетрудоспособности"),
    MATERNITY("Декретный", "Отпуск по беременности и родам"),
    STUDY("Учебный", "Учебный отпуск");

    private final String displayName;
    private final String description;
}
