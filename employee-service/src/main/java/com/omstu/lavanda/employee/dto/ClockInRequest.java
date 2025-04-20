package com.omstu.lavanda.employee.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClockInRequest {

    @NotNull(message = "ID сотрудника обязателен")
    private Long employeeId;

    @NotNull(message = "Дата обязательна")
    private LocalDate workDate;

    @NotNull(message = "Время прихода обязательно")
    private LocalTime clockIn;

    private String notes;
}
