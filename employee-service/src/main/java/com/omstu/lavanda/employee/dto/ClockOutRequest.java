package com.omstu.lavanda.employee.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClockOutRequest {

    @NotNull(message = "Время ухода обязательно")
    private LocalTime clockOut;

    private String notes;
}
