package com.omstu.lavanda.employee.controller;

import com.omstu.lavanda.employee.dto.*;
import com.omstu.lavanda.employee.mapper.EmployeeMapper;
import com.omstu.lavanda.employee.model.Department;
import com.omstu.lavanda.employee.model.Employee;
import com.omstu.lavanda.employee.model.EmployeeStatus;
import com.omstu.lavanda.employee.service.EmployeeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * REST контроллер для управления сотрудниками в LAVANDA ERP
 */
@Slf4j
@RestController
@RequestMapping("/api/employees")
@RequiredArgsConstructor
@Tag(name = "Employee Management", description = "API для управления сотрудниками в цветочной мастерской LAVANDA")
public class EmployeeController {

    private final EmployeeService employeeService;
    private final EmployeeMapper employeeMapper;

    // ==================== CRUD операции ====================

    @Operation(summary = "Создать нового сотрудника", description = "Создает нового сотрудника в системе")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Сотрудник успешно создан"),
            @ApiResponse(responseCode = "400", description = "Некорректные данные сотрудника"),
            @ApiResponse(responseCode = "409", description = "Сотрудник с таким email или телефоном уже существует"),
            @ApiResponse(responseCode = "500", description = "Внутренняя ошибка сервера")
    })
    @PostMapping
    public ResponseEntity<EmployeeDto> createEmployee(@Valid @RequestBody CreateEmployeeRequest request) {
        log.info("Создание нового сотрудника: {}", request.getFullName());
        
        Employee employee = employeeMapper.toEntity(request);
        Employee createdEmployee = employeeService.createEmployee(employee);
        EmployeeDto employeeDto = employeeMapper.toDto(createdEmployee);
        
        log.info("Сотрудник создан с ID: {}", createdEmployee.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(employeeDto);
    }

    @Operation(summary = "Получить сотрудника по ID", description = "Возвращает сотрудника по его идентификатору")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Сотрудник найден"),
            @ApiResponse(responseCode = "404", description = "Сотрудник не найден")
    })
    @GetMapping("/{id}")
    public ResponseEntity<EmployeeDto> getEmployeeById(
            @Parameter(description = "ID сотрудника") @PathVariable Long id) {
        log.debug("Получение сотрудника по ID: {}", id);
        
        return employeeService.getEmployeeById(id)
                .map(employeeMapper::toDto)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Получить всех сотрудников", description = "Возвращает список всех сотрудников с пагинацией и фильтрацией")
    @GetMapping
    public ResponseEntity<Page<EmployeeDto>> getAllEmployees(
            @Parameter(description = "Номер страницы (начиная с 0)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Размер страницы") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Поле для сортировки") @RequestParam(defaultValue = "fullName") String sortBy,
            @Parameter(description = "Направление сортировки") @RequestParam(defaultValue = "asc") String sortDir,
            @Parameter(description = "Поисковый запрос") @RequestParam(required = false) String search,
            @Parameter(description = "Фильтр по отделу") @RequestParam(required = false) Department department,
            @Parameter(description = "Фильтр по статусу") @RequestParam(required = false) EmployeeStatus status) {
        
        log.debug("Получение сотрудников: page={}, size={}, sortBy={}, sortDir={}, search={}, department={}, status={}", 
                  page, size, sortBy, sortDir, search, department, status);
        
        Sort sort = sortDir.equalsIgnoreCase("desc") ? 
                Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);
        
        Page<Employee> employees;
        
        if (search != null && !search.isEmpty()) {
            employees = employeeService.searchEmployees(search, pageable);
        } else {
            employees = employeeService.getAllEmployees(pageable);
        }
        
        Page<EmployeeDto> employeeDtos = employees.map(employeeMapper::toDto);
        
        return ResponseEntity.ok(employeeDtos);
    }

    @Operation(summary = "Обновить сотрудника", description = "Обновляет существующего сотрудника")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Сотрудник успешно обновлен"),
            @ApiResponse(responseCode = "404", description = "Сотрудник не найден"),
            @ApiResponse(responseCode = "400", description = "Некорректные данные сотрудника"),
            @ApiResponse(responseCode = "409", description = "Сотрудник с таким email или телефоном уже существует")
    })
    @PutMapping("/{id}")
    public ResponseEntity<EmployeeDto> updateEmployee(
            @Parameter(description = "ID сотрудника") @PathVariable Long id,
            @Valid @RequestBody UpdateEmployeeRequest request) {
        log.info("Обновление сотрудника с ID: {}", id);
        
        return employeeService.getEmployeeById(id)
                .map(existingEmployee -> {
                    employeeMapper.updateEntity(existingEmployee, request);
                    Employee updatedEmployee = employeeService.updateEmployee(existingEmployee);
                    return ResponseEntity.ok(employeeMapper.toDto(updatedEmployee));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Удалить сотрудника", description = "Удаляет сотрудника из системы")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Сотрудник успешно удален"),
            @ApiResponse(responseCode = "404", description = "Сотрудник не найден")
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEmployee(
            @Parameter(description = "ID сотрудника") @PathVariable Long id) {
        log.info("Удаление сотрудника с ID: {}", id);
        
        employeeService.deleteEmployee(id);
        return ResponseEntity.noContent().build();
    }

    // ==================== Управление статусом ====================

    @Operation(summary = "Изменить статус сотрудника", description = "Изменяет статус существующего сотрудника")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Статус сотрудника успешно изменен"),
            @ApiResponse(responseCode = "404", description = "Сотрудник не найден"),
            @ApiResponse(responseCode = "400", description = "Некорректный статус")
    })
    @PatchMapping("/{id}/status")
    public ResponseEntity<EmployeeDto> updateEmployeeStatus(
            @Parameter(description = "ID сотрудника") @PathVariable Long id,
            @Valid @RequestBody UpdateEmployeeStatusRequest request) {
        log.info("Изменение статуса сотрудника {} на {}", id, request.getNewStatus());
        
        try {
            Employee updatedEmployee = employeeService.updateEmployeeStatus(id, request.getNewStatus());
            return ResponseEntity.ok(employeeMapper.toDto(updatedEmployee));
        } catch (RuntimeException e) {
            log.error("Ошибка при изменении статуса сотрудника {}: {}", id, e.getMessage());
            return ResponseEntity.badRequest().build();
        }
    }

    @Operation(summary = "Уволить сотрудника", description = "Увольняет сотрудника с указанием причины")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Сотрудник уволен"),
            @ApiResponse(responseCode = "404", description = "Сотрудник не найден")
    })
    @PatchMapping("/{id}/terminate")
    public ResponseEntity<EmployeeDto> terminateEmployee(
            @Parameter(description = "ID сотрудника") @PathVariable Long id,
            @Parameter(description = "Причина увольнения") @RequestParam(required = false) String reason) {
        log.info("Увольнение сотрудника {} по причине: {}", id, reason);
        
        try {
            Employee terminatedEmployee = employeeService.terminateEmployee(id, reason);
            return ResponseEntity.ok(employeeMapper.toDto(terminatedEmployee));
        } catch (RuntimeException e) {
            log.error("Ошибка при увольнении сотрудника {}: {}", id, e.getMessage());
            return ResponseEntity.badRequest().build();
        }
    }

    // ==================== Фильтрация по отделам и статусам ====================

    @Operation(summary = "Получить сотрудников по отделу", description = "Возвращает список сотрудников определенного отдела")
    @GetMapping("/department/{department}")
    public ResponseEntity<List<EmployeeDto>> getEmployeesByDepartment(
            @Parameter(description = "Отдел") @PathVariable Department department) {
        log.debug("Получение сотрудников по отделу: {}", department);
        
        List<Employee> employees = employeeService.getEmployeesByDepartment(department);
        List<EmployeeDto> employeeDtos = employeeMapper.toDtoList(employees);
        
        return ResponseEntity.ok(employeeDtos);
    }

    @Operation(summary = "Получить сотрудников по статусу", description = "Возвращает список сотрудников с определенным статусом")
    @GetMapping("/status/{status}")
    public ResponseEntity<List<EmployeeDto>> getEmployeesByStatus(
            @Parameter(description = "Статус сотрудника") @PathVariable EmployeeStatus status) {
        log.debug("Получение сотрудников по статусу: {}", status);
        
        List<Employee> employees = employeeService.getEmployeesByStatus(status);
        List<EmployeeDto> employeeDtos = employeeMapper.toDtoList(employees);
        
        return ResponseEntity.ok(employeeDtos);
    }

    // ==================== Специальные запросы ====================

    @Operation(summary = "Получить активных флористов", description = "Возвращает список активных флористов для назначения на заказы")
    @GetMapping("/florists")
    public ResponseEntity<List<EmployeeSummaryDto>> getActiveFlorists() {
        log.debug("Получение активных флористов");
        
        List<Employee> florists = employeeService.getActiveFlorists();
        List<EmployeeSummaryDto> floristDtos = employeeMapper.toSummaryDtoList(florists);
        
        return ResponseEntity.ok(floristDtos);
    }

    @Operation(summary = "Получить активных курьеров", description = "Возвращает список активных курьеров для назначения на доставку")
    @GetMapping("/couriers")
    public ResponseEntity<List<EmployeeSummaryDto>> getActiveCouriers() {
        log.debug("Получение активных курьеров");
        
        List<Employee> couriers = employeeService.getActiveCouriers();
        List<EmployeeSummaryDto> courierDtos = employeeMapper.toSummaryDtoList(couriers);
        
        return ResponseEntity.ok(courierDtos);
    }

    @Operation(summary = "Получить краткий список сотрудников", description = "Возвращает краткую информацию о всех сотрудниках для выпадающих списков")
    @GetMapping("/summary")
    public ResponseEntity<List<EmployeeSummaryDto>> getEmployeesSummary() {
        log.debug("Получение краткого списка сотрудников");
        
        List<Employee> employees = employeeService.getAllEmployees();
        List<EmployeeSummaryDto> summaryDtos = employeeMapper.toSummaryDtoList(employees);
        
        return ResponseEntity.ok(summaryDtos);
    }

    // ==================== Статистика ====================

    @Operation(summary = "Получить статистику сотрудников", description = "Возвращает статистику по сотрудникам")
    @GetMapping("/statistics")
    public ResponseEntity<EmployeeStatistics> getEmployeeStatistics() {
        log.debug("Получение статистики сотрудников");
        
        EmployeeStatistics statistics = employeeService.getEmployeeStatistics();
        return ResponseEntity.ok(statistics);
    }

    // ==================== Справочники ====================

    @Operation(summary = "Получить список отделов", description = "Возвращает список всех доступных отделов")
    @GetMapping("/departments")
    public ResponseEntity<List<Map<String, String>>> getDepartments() {
        log.debug("Получение списка отделов");
        
        List<Map<String, String>> departments = Arrays.stream(Department.values())
                .map(d -> Map.of(
                        "value", d.name(),
                        "displayName", d.getDisplayName(),
                        "description", d.getDescription()
                ))
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(departments);
    }

    @Operation(summary = "Получить список статусов", description = "Возвращает список всех доступных статусов сотрудников")
    @GetMapping("/statuses")
    public ResponseEntity<List<Map<String, String>>> getStatuses() {
        log.debug("Получение списка статусов");
        
        List<Map<String, String>> statuses = Arrays.stream(EmployeeStatus.values())
                .map(s -> Map.of(
                        "value", s.name(),
                        "displayName", s.getDisplayName(),
                        "description", s.getDescription()
                ))
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(statuses);
    }

    // ==================== Проверка уникальности ====================

    @Operation(summary = "Проверить уникальность email", description = "Проверяет, существует ли сотрудник с указанным email")
    @GetMapping("/check-email")
    public ResponseEntity<Map<String, Boolean>> checkEmailExists(
            @Parameter(description = "Email для проверки") @RequestParam String email,
            @Parameter(description = "ID сотрудника для исключения из проверки") @RequestParam(required = false) Long excludeId) {
        
        boolean exists;
        if (excludeId != null) {
            exists = employeeService.isEmailExistsForOther(email, excludeId);
        } else {
            exists = employeeService.isEmailExists(email);
        }
        
        return ResponseEntity.ok(Map.of("exists", exists));
    }

    @Operation(summary = "Проверить уникальность телефона", description = "Проверяет, существует ли сотрудник с указанным телефоном")
    @GetMapping("/check-phone")
    public ResponseEntity<Map<String, Boolean>> checkPhoneExists(
            @Parameter(description = "Телефон для проверки") @RequestParam String phone,
            @Parameter(description = "ID сотрудника для исключения из проверки") @RequestParam(required = false) Long excludeId) {
        
        boolean exists;
        if (excludeId != null) {
            exists = employeeService.isPhoneExistsForOther(phone, excludeId);
        } else {
            exists = employeeService.isPhoneExists(phone);
        }
        
        return ResponseEntity.ok(Map.of("exists", exists));
    }
}
