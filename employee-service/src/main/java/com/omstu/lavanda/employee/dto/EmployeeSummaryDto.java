package com.omstu.lavanda.employee.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO для краткой информации о сотруднике (для выпадающих списков)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmployeeSummaryDto {

    private Long id;
    private String fullName;
    private String position;
    private String departmentDisplayName;
    private String avatarUrl;
}
