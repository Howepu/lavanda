package com.omstu.lavanda.employee.service;

import com.omstu.lavanda.employee.dto.CreateWorkScheduleRequest;
import com.omstu.lavanda.employee.dto.UpdateWorkScheduleRequest;
import com.omstu.lavanda.employee.dto.WorkScheduleDto;
import com.omstu.lavanda.employee.model.Department;

import java.time.LocalDate;
import java.util.List;

public interface WorkScheduleService {

    WorkScheduleDto createSchedule(CreateWorkScheduleRequest request);

    WorkScheduleDto getScheduleById(Long id);

    List<WorkScheduleDto> getSchedulesByEmployee(Long employeeId);

    List<WorkScheduleDto> getSchedulesByEmployeeAndDateRange(Long employeeId, LocalDate startDate, LocalDate endDate);

    List<WorkScheduleDto> getSchedulesByDateRange(LocalDate startDate, LocalDate endDate);

    List<WorkScheduleDto> getSchedulesByDepartmentAndDateRange(Department department, LocalDate startDate, LocalDate endDate);

    WorkScheduleDto updateSchedule(Long id, UpdateWorkScheduleRequest request);

    void deleteSchedule(Long id);

    List<WorkScheduleDto> getSchedulesByEmployeesAndDateRange(List<Long> employeeIds, LocalDate startDate, LocalDate endDate);
}
