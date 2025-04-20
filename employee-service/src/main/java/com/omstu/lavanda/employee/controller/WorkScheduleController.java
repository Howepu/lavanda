package com.omstu.lavanda.employee.controller;

import com.omstu.lavanda.employee.dto.CreateWorkScheduleRequest;
import com.omstu.lavanda.employee.dto.UpdateWorkScheduleRequest;
import com.omstu.lavanda.employee.dto.WorkScheduleDto;
import com.omstu.lavanda.employee.model.Department;
import com.omstu.lavanda.employee.service.WorkScheduleService;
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
@RequestMapping("/api/schedules")
@RequiredArgsConstructor
@Tag(name = "Work Schedule Management", description = "API для управления рабочими сменами")
public class WorkScheduleController {

    private final WorkScheduleService scheduleService;

    @Operation(summary = "Создать смену")
    @PostMapping
    public ResponseEntity<WorkScheduleDto> createSchedule(@Valid @RequestBody CreateWorkScheduleRequest request) {
        log.info("POST /api/schedules - создание смены для сотрудника {}", request.getEmployeeId());
        WorkScheduleDto created = scheduleService.createSchedule(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Operation(summary = "Получить смену по ID")
    @GetMapping("/{id}")
    public ResponseEntity<WorkScheduleDto> getScheduleById(
            @Parameter(description = "ID смены") @PathVariable Long id) {
        return ResponseEntity.ok(scheduleService.getScheduleById(id));
    }

    @Operation(summary = "Получить смены сотрудника")
    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<List<WorkScheduleDto>> getSchedulesByEmployee(
            @Parameter(description = "ID сотрудника") @PathVariable Long employeeId) {
        return ResponseEntity.ok(scheduleService.getSchedulesByEmployee(employeeId));
    }

    @Operation(summary = "Получить смены сотрудника за период")
    @GetMapping("/employee/{employeeId}/range")
    public ResponseEntity<List<WorkScheduleDto>> getSchedulesByEmployeeAndDateRange(
            @PathVariable Long employeeId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(scheduleService.getSchedulesByEmployeeAndDateRange(employeeId, startDate, endDate));
    }

    @Operation(summary = "Получить все смены за период")
    @GetMapping("/range")
    public ResponseEntity<List<WorkScheduleDto>> getSchedulesByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(scheduleService.getSchedulesByDateRange(startDate, endDate));
    }

    @Operation(summary = "Получить смены по отделу за период")
    @GetMapping("/department/{department}")
    public ResponseEntity<List<WorkScheduleDto>> getSchedulesByDepartmentAndDateRange(
            @PathVariable Department department,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(scheduleService.getSchedulesByDepartmentAndDateRange(department, startDate, endDate));
    }

    @Operation(summary = "Обновить смену")
    @PutMapping("/{id}")
    public ResponseEntity<WorkScheduleDto> updateSchedule(
            @PathVariable Long id,
            @Valid @RequestBody UpdateWorkScheduleRequest request) {
        return ResponseEntity.ok(scheduleService.updateSchedule(id, request));
    }

    @Operation(summary = "Удалить смену")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSchedule(@PathVariable Long id) {
        scheduleService.deleteSchedule(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Получить смены для нескольких сотрудников")
    @PostMapping("/batch")
    public ResponseEntity<List<WorkScheduleDto>> getSchedulesForEmployees(
            @RequestBody List<Long> employeeIds,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(scheduleService.getSchedulesByEmployeesAndDateRange(employeeIds, startDate, endDate));
    }
}
