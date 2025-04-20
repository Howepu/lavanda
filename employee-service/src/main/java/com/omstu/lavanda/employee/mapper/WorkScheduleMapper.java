package com.omstu.lavanda.employee.mapper;

import com.omstu.lavanda.employee.dto.CreateWorkScheduleRequest;
import com.omstu.lavanda.employee.dto.UpdateWorkScheduleRequest;
import com.omstu.lavanda.employee.dto.WorkScheduleDto;
import com.omstu.lavanda.employee.model.Employee;
import com.omstu.lavanda.employee.model.WorkSchedule;
import org.mapstruct.*;

import java.util.List;

@Mapper(componentModel = "spring", nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface WorkScheduleMapper {

    @Mapping(target = "employeeId", source = "employee.id")
    @Mapping(target = "employeeName", source = "employee.fullName")
    @Mapping(target = "shiftTypeDisplayName", expression = "java(schedule.getShiftType().getDisplayName())")
    WorkScheduleDto toDto(WorkSchedule schedule);

    List<WorkScheduleDto> toDtoList(List<WorkSchedule> schedules);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "employee", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    WorkSchedule toEntity(CreateWorkScheduleRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "employee", ignore = true)
    @Mapping(target = "workDate", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(@MappingTarget WorkSchedule schedule, UpdateWorkScheduleRequest request);
}
