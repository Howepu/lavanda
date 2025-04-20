package com.omstu.lavanda.employee.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApproveVacationRequest {

    @NotNull(message = "ID утверждающего обязателен")
    private Long approvedBy;
}
