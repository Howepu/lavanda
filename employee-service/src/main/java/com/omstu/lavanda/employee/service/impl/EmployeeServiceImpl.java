package com.omstu.lavanda.employee.service.impl;

import com.omstu.lavanda.employee.dto.EmployeeStatistics;
import com.omstu.lavanda.employee.exception.EmployeeNotFoundException;
import com.omstu.lavanda.employee.exception.DuplicateEmailException;
import com.omstu.lavanda.employee.exception.DuplicatePhoneException;
import com.omstu.lavanda.employee.model.Department;
import com.omstu.lavanda.employee.model.Employee;
import com.omstu.lavanda.employee.model.EmployeeStatus;
import com.omstu.lavanda.employee.repository.EmployeeRepository;
import com.omstu.lavanda.employee.service.EmployeeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Реализация сервиса для управления сотрудниками в LAVANDA ERP
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class EmployeeServiceImpl implements EmployeeService {

    private final EmployeeRepository employeeRepository;

    @Override
    public Employee createEmployee(Employee employee) {
        log.info("Создание нового сотрудника: {}", employee.getFullName());

        // Проверяем уникальность email
        if (employee.getEmail() != null && employeeRepository.existsByEmail(employee.getEmail())) {
            throw new DuplicateEmailException("Сотрудник с email " + employee.getEmail() + " уже существует");
        }

        // Проверяем уникальность телефона
        if (employee.getPhone() != null && employeeRepository.existsByPhone(employee.getPhone())) {
            throw new DuplicatePhoneException("Сотрудник с телефоном " + employee.getPhone() + " уже существует");
        }

        // Устанавливаем статус по умолчанию
        if (employee.getStatus() == null) {
            employee.setStatus(EmployeeStatus.ACTIVE);
        }

        Employee savedEmployee = employeeRepository.save(employee);
        log.info("Сотрудник создан с ID: {}", savedEmployee.getId());
        
        return savedEmployee;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Employee> getEmployeeById(Long id) {
        log.debug("Получение сотрудника по ID: {}", id);
        return employeeRepository.findById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Employee> getEmployeeByEmail(String email) {
        log.debug("Получение сотрудника по email: {}", email);
        return employeeRepository.findByEmail(email);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Employee> getEmployeeByPhone(String phone) {
        log.debug("Получение сотрудника по телефону: {}", phone);
        return employeeRepository.findByPhone(phone);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Employee> getAllEmployees(Pageable pageable) {
        log.debug("Получение всех сотрудников с пагинацией");
        return employeeRepository.findAll(pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Employee> getAllEmployees() {
        log.debug("Получение всех сотрудников");
        return employeeRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Employee> getEmployeesByDepartment(Department department) {
        log.debug("Получение сотрудников по отделу: {}", department);
        return employeeRepository.findByDepartment(department);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Employee> getEmployeesByStatus(EmployeeStatus status) {
        log.debug("Получение сотрудников по статусу: {}", status);
        return employeeRepository.findByStatus(status);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Employee> getEmployeesByDepartmentAndStatus(Department department, EmployeeStatus status) {
        log.debug("Получение сотрудников по отделу {} и статусу {}", department, status);
        return employeeRepository.findByDepartmentAndStatus(department, status);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Employee> searchEmployees(String searchTerm, Pageable pageable) {
        log.debug("Поиск сотрудников по запросу: {}", searchTerm);
        return employeeRepository.searchEmployees(searchTerm, pageable);
    }

    @Override
    public Employee updateEmployee(Employee employee) {
        log.info("Обновление сотрудника с ID: {}", employee.getId());
        
        if (!employeeRepository.existsById(employee.getId())) {
            throw new EmployeeNotFoundException("Сотрудник с ID " + employee.getId() + " не найден");
        }

        // Проверяем уникальность email для других сотрудников
        if (employee.getEmail() != null && isEmailExistsForOther(employee.getEmail(), employee.getId())) {
            throw new DuplicateEmailException("Сотрудник с email " + employee.getEmail() + " уже существует");
        }

        // Проверяем уникальность телефона для других сотрудников
        if (employee.getPhone() != null && isPhoneExistsForOther(employee.getPhone(), employee.getId())) {
            throw new DuplicatePhoneException("Сотрудник с телефоном " + employee.getPhone() + " уже существует");
        }

        Employee updatedEmployee = employeeRepository.save(employee);
        log.info("Сотрудник обновлен: {}", updatedEmployee.getId());
        
        return updatedEmployee;
    }

    @Override
    public Employee updateEmployeeStatus(Long employeeId, EmployeeStatus newStatus) {
        log.info("Изменение статуса сотрудника {} на {}", employeeId, newStatus);
        
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new EmployeeNotFoundException("Сотрудник с ID " + employeeId + " не найден"));
        
        employee.setStatus(newStatus);
        
        // Если увольняем сотрудника, устанавливаем дату увольнения
        if (newStatus == EmployeeStatus.TERMINATED && employee.getTerminationDate() == null) {
            employee.setTerminationDate(LocalDate.now());
        }
        
        return employeeRepository.save(employee);
    }

    @Override
    public Employee terminateEmployee(Long employeeId, String reason) {
        log.info("Увольнение сотрудника {} по причине: {}", employeeId, reason);
        
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new EmployeeNotFoundException("Сотрудник с ID " + employeeId + " не найден"));
        
        employee.setStatus(EmployeeStatus.TERMINATED);
        employee.setTerminationDate(LocalDate.now());
        
        if (reason != null && !reason.isEmpty()) {
            String notes = employee.getNotes() != null ? employee.getNotes() + "\n" : "";
            employee.setNotes(notes + "Причина увольнения: " + reason);
        }
        
        return employeeRepository.save(employee);
    }

    @Override
    public void deleteEmployee(Long employeeId) {
        log.info("Удаление сотрудника с ID: {}", employeeId);
        
        if (!employeeRepository.existsById(employeeId)) {
            throw new EmployeeNotFoundException("Сотрудник с ID " + employeeId + " не найден");
        }
        
        employeeRepository.deleteById(employeeId);
        log.info("Сотрудник удален: {}", employeeId);
    }

    @Override
    @Transactional(readOnly = true)
    public EmployeeStatistics getEmployeeStatistics() {
        log.debug("Получение статистики сотрудников");
        
        LocalDate now = LocalDate.now();
        LocalDate startOfMonth = now.withDayOfMonth(1);
        
        // Подсчет по статусам
        Long totalEmployees = employeeRepository.count();
        Long activeEmployees = employeeRepository.countByStatus(EmployeeStatus.ACTIVE);
        Long onVacationEmployees = employeeRepository.countByStatus(EmployeeStatus.ON_VACATION);
        Long onSickLeaveEmployees = employeeRepository.countByStatus(EmployeeStatus.SICK_LEAVE);
        Long newEmployeesThisMonth = employeeRepository.countByHireDateBetween(startOfMonth, now);
        
        // Финансы
        BigDecimal totalPayroll = employeeRepository.calculateTotalPayroll();
        BigDecimal averageSalary = employeeRepository.calculateAverageSalary();
        
        // Подсчет по отделам
        Map<String, Long> employeesByDepartment = new HashMap<>();
        Map<String, BigDecimal> payrollByDepartment = new HashMap<>();
        
        for (Department department : Department.values()) {
            Long count = employeeRepository.countByDepartment(department);
            employeesByDepartment.put(department.getDisplayName(), count);
            
            BigDecimal payroll = employeeRepository.calculatePayrollByDepartment(department);
            payrollByDepartment.put(department.getDisplayName(), payroll);
        }
        
        return EmployeeStatistics.builder()
                .totalEmployees(totalEmployees)
                .activeEmployees(activeEmployees)
                .onVacationEmployees(onVacationEmployees)
                .onSickLeaveEmployees(onSickLeaveEmployees)
                .totalPayroll(totalPayroll)
                .averageSalary(averageSalary)
                .newEmployeesThisMonth(newEmployeesThisMonth)
                .employeesByDepartment(employeesByDepartment)
                .payrollByDepartment(payrollByDepartment)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Employee> getActiveFlorists() {
        log.debug("Получение активных флористов");
        return employeeRepository.findActiveFlorists();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Employee> getActiveCouriers() {
        log.debug("Получение активных курьеров");
        return employeeRepository.findActiveCouriers();
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isEmailExists(String email) {
        return employeeRepository.existsByEmail(email);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isPhoneExists(String phone) {
        return employeeRepository.existsByPhone(phone);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isEmailExistsForOther(String email, Long employeeId) {
        return employeeRepository.findByEmail(email)
                .map(employee -> !employee.getId().equals(employeeId))
                .orElse(false);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isPhoneExistsForOther(String phone, Long employeeId) {
        return employeeRepository.findByPhone(phone)
                .map(employee -> !employee.getId().equals(employeeId))
                .orElse(false);
    }
}
