package com.omstu.lavanda.employee.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VacationBalanceDto {

    private Long employeeId;
    private String employeeName;
    private int year;
    private int totalVacationDays;
    private int usedVacationDays;
    private int remainingVacationDays;
    private int usedSickDays;
    private int usedUnpaidDays;
}
