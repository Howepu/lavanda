package com.omstu.lavanda.employee.dto;

import com.omstu.lavanda.employee.model.VacationType;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateVacationRequest {

    @NotNull(message = "ID сотрудника обязателен")
    private Long employeeId;

    @NotNull(message = "Тип отпуска обязателен")
    private VacationType vacationType;

    @NotNull(message = "Дата начала обязательна")
    private LocalDate startDate;

    @NotNull(message = "Дата окончания обязательна")
    private LocalDate endDate;

    private String reason;
}
