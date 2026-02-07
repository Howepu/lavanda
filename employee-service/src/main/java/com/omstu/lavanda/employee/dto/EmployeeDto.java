package com.omstu.lavanda.employee.dto;

import com.omstu.lavanda.employee.model.Department;
import com.omstu.lavanda.employee.model.EmployeeStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * DTO для сотрудника в LAVANDA ERP
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmployeeDto {

    private Long id;
    private String fullName;
    private String position;
    private Department department;
    private String departmentDisplayName;
    private String email;
    private String phone;
    private BigDecimal salary;
    private EmployeeStatus status;
    private String statusDisplayName;
    private LocalDate hireDate;
    private LocalDate terminationDate;
    private String avatarUrl;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
