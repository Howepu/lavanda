package com.omstu.lavanda.employee.dto;

import com.omstu.lavanda.employee.model.ShiftType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateWorkScheduleRequest {

    private LocalTime startTime;
    private LocalTime endTime;
    private ShiftType shiftType;
    private String notes;
}
