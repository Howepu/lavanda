package com.omstu.lavanda.employee.controller;

import com.omstu.lavanda.employee.dto.ClockInRequest;
import com.omstu.lavanda.employee.dto.ClockOutRequest;
import com.omstu.lavanda.employee.dto.TimeEntryDto;
import com.omstu.lavanda.employee.dto.TimeReportDto;
import com.omstu.lavanda.employee.service.TimeEntryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/time-entries")
@RequiredArgsConstructor
@Tag(name = "Time Tracking", description = "API для учёта рабочего времени")
public class TimeEntryController {

    private final TimeEntryService timeEntryService;

    @Operation(summary = "Отметить приход (clock-in)")
    @PostMapping("/clock-in")
    public ResponseEntity<TimeEntryDto> clockIn(@Valid @RequestBody ClockInRequest request) {
        log.info("POST /api/time-entries/clock-in - сотрудник {}", request.getEmployeeId());
        TimeEntryDto created = timeEntryService.clockIn(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Operation(summary = "Отметить уход (clock-out)")
    @PostMapping("/{id}/clock-out")
    public ResponseEntity<TimeEntryDto> clockOut(
            @PathVariable Long id,
            @Valid @RequestBody ClockOutRequest request) {
        log.info("POST /api/time-entries/{}/clock-out", id);
        return ResponseEntity.ok(timeEntryService.clockOut(id, request));
    }

    @Operation(summary = "Получить запись по ID")
    @GetMapping("/{id}")
    public ResponseEntity<TimeEntryDto> getEntryById(@PathVariable Long id) {
        return ResponseEntity.ok(timeEntryService.getEntryById(id));
    }

    @Operation(summary = "Получить записи сотрудника")
    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<List<TimeEntryDto>> getEntriesByEmployee(
            @Parameter(description = "ID сотрудника") @PathVariable Long employeeId) {
        return ResponseEntity.ok(timeEntryService.getEntriesByEmployee(employeeId));
    }

    @Operation(summary = "Получить записи сотрудника за период")
    @GetMapping("/employee/{employeeId}/range")
    public ResponseEntity<List<TimeEntryDto>> getEntriesByEmployeeAndDateRange(
            @PathVariable Long employeeId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(timeEntryService.getEntriesByEmployeeAndDateRange(employeeId, startDate, endDate));
    }

    @Operation(summary = "Получить все записи за период")
    @GetMapping("/range")
    public ResponseEntity<List<TimeEntryDto>> getEntriesByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(timeEntryService.getEntriesByDateRange(startDate, endDate));
    }

    @Operation(summary = "Получить опоздания за период")
    @GetMapping("/late")
    public ResponseEntity<List<TimeEntryDto>> getLateEntries(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(timeEntryService.getLateEntries(startDate, endDate));
    }

    @Operation(summary = "Получить отчёт о рабочем времени")
    @GetMapping("/report/{employeeId}")
    public ResponseEntity<TimeReportDto> getTimeReport(
            @PathVariable Long employeeId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(timeEntryService.getTimeReport(employeeId, startDate, endDate));
    }

    @Operation(summary = "Обновить запись")
    @PutMapping("/{id}")
    public ResponseEntity<TimeEntryDto> updateEntry(
            @PathVariable Long id,
            @RequestBody TimeEntryDto dto) {
        return ResponseEntity.ok(timeEntryService.updateEntry(id, dto));
    }

    @Operation(summary = "Удалить запись")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEntry(@PathVariable Long id) {
        timeEntryService.deleteEntry(id);
        return ResponseEntity.noContent().build();
    }
}
