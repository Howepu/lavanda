package com.omstu.lavanda.employee.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum ShiftType {

    MORNING("Утренняя", "08:00 - 16:00"),
    DAY("Дневная", "12:00 - 20:00"),
    EVENING("Вечерняя", "16:00 - 00:00"),
    NIGHT("Ночная", "00:00 - 08:00"),
    FULL_DAY("Полный день", "08:00 - 20:00");

    private final String displayName;
    private final String defaultHours;
}
