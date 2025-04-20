package com.omstu.lavanda.employee.service;

import com.omstu.lavanda.employee.dto.ClockInRequest;
import com.omstu.lavanda.employee.dto.ClockOutRequest;
import com.omstu.lavanda.employee.dto.TimeEntryDto;
import com.omstu.lavanda.employee.dto.TimeReportDto;

import java.time.LocalDate;
import java.util.List;

public interface TimeEntryService {

    TimeEntryDto clockIn(ClockInRequest request);

    TimeEntryDto clockOut(Long entryId, ClockOutRequest request);

    TimeEntryDto getEntryById(Long id);

    List<TimeEntryDto> getEntriesByEmployee(Long employeeId);

    List<TimeEntryDto> getEntriesByEmployeeAndDateRange(Long employeeId, LocalDate startDate, LocalDate endDate);

    List<TimeEntryDto> getEntriesByDateRange(LocalDate startDate, LocalDate endDate);

    List<TimeEntryDto> getLateEntries(LocalDate startDate, LocalDate endDate);

    TimeReportDto getTimeReport(Long employeeId, LocalDate startDate, LocalDate endDate);

    TimeEntryDto updateEntry(Long id, TimeEntryDto dto);

    void deleteEntry(Long id);
}
