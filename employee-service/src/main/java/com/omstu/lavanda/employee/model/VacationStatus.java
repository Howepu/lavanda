package com.omstu.lavanda.employee.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum VacationStatus {

    PENDING("На согласовании", "Заявка ожидает рассмотрения"),
    APPROVED("Утверждён", "Отпуск согласован"),
    REJECTED("Отклонён", "Заявка отклонена"),
    CANCELLED("Отменён", "Отпуск отменён сотрудником");

    private final String displayName;
    private final String description;
}
