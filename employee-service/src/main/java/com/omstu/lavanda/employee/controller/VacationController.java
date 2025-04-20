package com.omstu.lavanda.employee.controller;

import com.omstu.lavanda.employee.dto.ApproveVacationRequest;
import com.omstu.lavanda.employee.dto.CreateVacationRequest;
import com.omstu.lavanda.employee.dto.RejectVacationRequest;
import com.omstu.lavanda.employee.dto.VacationBalanceDto;
import com.omstu.lavanda.employee.dto.VacationDto;
import com.omstu.lavanda.employee.model.VacationStatus;
import com.omstu.lavanda.employee.service.VacationService;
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
@RequestMapping("/api/vacations")
@RequiredArgsConstructor
@Tag(name = "Vacation Management", description = "API для управления отпусками")
public class VacationController {

    private final VacationService vacationService;

    @Operation(summary = "Создать заявку на отпуск")
    @PostMapping
    public ResponseEntity<VacationDto> createVacation(@Valid @RequestBody CreateVacationRequest request) {
        log.info("POST /api/vacations - создание отпуска для сотрудника {}", request.getEmployeeId());
        VacationDto created = vacationService.createVacation(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Operation(summary = "Получить отпуск по ID")
    @GetMapping("/{id}")
    public ResponseEntity<VacationDto> getVacationById(@PathVariable Long id) {
        return ResponseEntity.ok(vacationService.getVacationById(id));
    }

    @Operation(summary = "Получить отпуска сотрудника")
    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<List<VacationDto>> getVacationsByEmployee(
            @Parameter(description = "ID сотрудника") @PathVariable Long employeeId) {
        return ResponseEntity.ok(vacationService.getVacationsByEmployee(employeeId));
    }

    @Operation(summary = "Получить отпуска сотрудника по статусу")
    @GetMapping("/employee/{employeeId}/status/{status}")
    public ResponseEntity<List<VacationDto>> getVacationsByEmployeeAndStatus(
            @PathVariable Long employeeId,
            @PathVariable VacationStatus status) {
        return ResponseEntity.ok(vacationService.getVacationsByEmployeeAndStatus(employeeId, status));
    }

    @Operation(summary = "Получить отпуска по статусу")
    @GetMapping("/status/{status}")
    public ResponseEntity<List<VacationDto>> getVacationsByStatus(
            @Parameter(description = "Статус отпуска") @PathVariable VacationStatus status) {
        return ResponseEntity.ok(vacationService.getVacationsByStatus(status));
    }

    @Operation(summary = "Получить отпуска на согласовании")
    @GetMapping("/pending")
    public ResponseEntity<List<VacationDto>> getPendingVacations() {
        return ResponseEntity.ok(vacationService.getPendingVacations());
    }

    @Operation(summary = "Утвердить отпуск")
    @PostMapping("/{id}/approve")
    public ResponseEntity<VacationDto> approveVacation(
            @PathVariable Long id,
            @Valid @RequestBody ApproveVacationRequest request) {
        log.info("POST /api/vacations/{}/approve - утверждение", id);
        return ResponseEntity.ok(vacationService.approveVacation(id, request));
    }

    @Operation(summary = "Отклонить отпуск")
    @PostMapping("/{id}/reject")
    public ResponseEntity<VacationDto> rejectVacation(
            @PathVariable Long id,
            @Valid @RequestBody RejectVacationRequest request) {
        log.info("POST /api/vacations/{}/reject - отклонение", id);
        return ResponseEntity.ok(vacationService.rejectVacation(id, request));
    }

    @Operation(summary = "Отменить отпуск")
    @PostMapping("/{id}/cancel")
    public ResponseEntity<VacationDto> cancelVacation(@PathVariable Long id) {
        log.info("POST /api/vacations/{}/cancel - отмена", id);
        return ResponseEntity.ok(vacationService.cancelVacation(id));
    }

    @Operation(summary = "Получить баланс отпускных дней")
    @GetMapping("/balance/{employeeId}")
    public ResponseEntity<VacationBalanceDto> getVacationBalance(
            @PathVariable Long employeeId,
            @RequestParam(required = false, defaultValue = "2026") int year) {
        return ResponseEntity.ok(vacationService.getVacationBalance(employeeId, year));
    }

    @Operation(summary = "Получить активные отпуска на дату")
    @GetMapping("/active-on-date")
    public ResponseEntity<List<VacationDto>> getActiveVacationsOnDate(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(vacationService.getActiveVacationsOnDate(date));
    }

    @Operation(summary = "Проверить пересечение отпусков")
    @GetMapping("/check-overlap/{employeeId}")
    public ResponseEntity<Boolean> hasOverlappingVacations(
            @PathVariable Long employeeId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(vacationService.hasOverlappingVacations(employeeId, startDate, endDate));
    }

    @Operation(summary = "Удалить отпуск")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteVacation(@PathVariable Long id) {
        vacationService.deleteVacation(id);
        return ResponseEntity.noContent().build();
    }
}
