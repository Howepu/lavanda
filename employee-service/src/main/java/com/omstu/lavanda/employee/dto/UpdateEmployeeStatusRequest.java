package com.omstu.lavanda.employee.dto;

import com.omstu.lavanda.employee.model.EmployeeStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO для изменения статуса сотрудника в LAVANDA ERP
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateEmployeeStatusRequest {

    @NotNull(message = "Новый статус обязателен")
    private EmployeeStatus newStatus;
    
    private String reason;
}
