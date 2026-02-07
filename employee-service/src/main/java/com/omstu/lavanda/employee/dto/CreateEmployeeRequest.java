package com.omstu.lavanda.employee.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.omstu.lavanda.employee.model.Department;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * DTO для создания нового сотрудника в LAVANDA ERP
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateEmployeeRequest {

    @NotBlank(message = "Полное имя обязательно")
    @Size(min = 2, max = 150, message = "Полное имя должно быть от 2 до 150 символов")
    private String fullName;

    @NotBlank(message = "Должность обязательна")
    @Size(min = 2, max = 100, message = "Должность должна быть от 2 до 100 символов")
    private String position;

    @NotNull(message = "Отдел обязателен")
    private Department department;

    @Email(message = "Некорректный формат email")
    private String email;

    @Pattern(regexp = "^\\+?[78][-\\s]?\\(?\\d{3}\\)?[-\\s]?\\d{3}[-\\s]?\\d{2}[-\\s]?\\d{2}$", 
             message = "Некорректный формат телефона")
    private String phone;

    @DecimalMin(value = "0.0", message = "Зарплата не может быть отрицательной")
    @Digits(integer = 8, fraction = 2, message = "Некорректный формат зарплаты")
    private BigDecimal salary;

    @NotNull(message = "Дата начала работы обязательна")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate hireDate;

    private String avatarUrl;

    @Size(max = 2000, message = "Заметки не должны превышать 2000 символов")
    private String notes;
}
