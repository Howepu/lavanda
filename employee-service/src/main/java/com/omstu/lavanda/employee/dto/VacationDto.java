package com.omstu.lavanda.employee.dto;

import com.omstu.lavanda.employee.model.VacationStatus;
import com.omstu.lavanda.employee.model.VacationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VacationDto {

    private Long id;
    private Long employeeId;
    private String employeeName;
    private VacationType vacationType;
    private String vacationTypeDisplayName;
    private LocalDate startDate;
    private LocalDate endDate;
    private Integer totalDays;
    private VacationStatus status;
    private String statusDisplayName;
    private String reason;
    private Long approvedBy;
    private String approvedByName;
    private LocalDateTime approvedAt;
    private String rejectionReason;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
