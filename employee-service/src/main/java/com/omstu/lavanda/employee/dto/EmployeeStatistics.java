package com.omstu.lavanda.employee.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.Map;

/**
 * DTO для статистики сотрудников в LAVANDA ERP
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmployeeStatistics {

    /**
     * Общее количество сотрудников
     */
    private Long totalEmployees;

    /**
     * Количество активных сотрудников
     */
    private Long activeEmployees;

    /**
     * Количество сотрудников в отпуске
     */
    private Long onVacationEmployees;

    /**
     * Количество сотрудников на больничном
     */
    private Long onSickLeaveEmployees;

    /**
     * Общий фонд оплаты труда
     */
    private BigDecimal totalPayroll;

    /**
     * Средняя зарплата
     */
    private BigDecimal averageSalary;

    /**
     * Количество новых сотрудников за месяц
     */
    private Long newEmployeesThisMonth;

    /**
     * Количество сотрудников по отделам
     */
    private Map<String, Long> employeesByDepartment;

    /**
     * Фонд оплаты по отделам
     */
    private Map<String, BigDecimal> payrollByDepartment;
}
