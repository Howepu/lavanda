package com.omstu.lavanda.employee.mapper;

import com.omstu.lavanda.employee.dto.ClockInRequest;
import com.omstu.lavanda.employee.dto.TimeEntryDto;
import com.omstu.lavanda.employee.model.TimeEntry;
import org.mapstruct.*;

import java.util.List;

@Mapper(componentModel = "spring", nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface TimeEntryMapper {

    @Mapping(target = "employeeId", source = "employee.id")
    @Mapping(target = "employeeName", source = "employee.fullName")
    TimeEntryDto toDto(TimeEntry timeEntry);

    List<TimeEntryDto> toDtoList(List<TimeEntry> timeEntries);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "employee", ignore = true)
    @Mapping(target = "clockOut", ignore = true)
    @Mapping(target = "hoursWorked", ignore = true)
    @Mapping(target = "overtimeHours", ignore = true)
    @Mapping(target = "isLate", ignore = true)
    @Mapping(target = "lateMinutes", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    TimeEntry toEntity(ClockInRequest request);
}
