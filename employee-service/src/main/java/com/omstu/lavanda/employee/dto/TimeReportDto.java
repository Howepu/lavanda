package com.omstu.lavanda.employee.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TimeReportDto {

    private Long employeeId;
    private String employeeName;
    private String department;
    private BigDecimal totalHoursWorked;
    private BigDecimal totalOvertimeHours;
    private Long lateCount;
    private Integer workDaysCount;
    private BigDecimal averageHoursPerDay;
}
