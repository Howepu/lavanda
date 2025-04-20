package com.omstu.lavanda.employee.dto;

import com.omstu.lavanda.employee.model.ShiftType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkScheduleDto {

    private Long id;
    private Long employeeId;
    private String employeeName;
    private LocalDate workDate;
    private LocalTime startTime;
    private LocalTime endTime;
    private ShiftType shiftType;
    private String shiftTypeDisplayName;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
