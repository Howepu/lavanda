package com.omstu.lavanda.employee.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RejectVacationRequest {

    @NotNull(message = "ID отклоняющего обязателен")
    private Long rejectedBy;

    @NotBlank(message = "Причина отклонения обязательна")
    private String reason;
}
