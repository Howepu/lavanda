package com.omstu.lavanda.employee.service;

import com.omstu.lavanda.employee.dto.EmployeeStatistics;
import com.omstu.lavanda.employee.model.Department;
import com.omstu.lavanda.employee.model.Employee;
import com.omstu.lavanda.employee.model.EmployeeStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

/**
 * Сервис для управления сотрудниками в цветочной мастерской LAVANDA
 */
public interface EmployeeService {

    /**
     * Создать нового сотрудника
     */
    Employee createEmployee(Employee employee);

    /**
     * Получить сотрудника по ID
     */
    Optional<Employee> getEmployeeById(Long id);

    /**
     * Получить сотрудника по email
     */
    Optional<Employee> getEmployeeByEmail(String email);

    /**
     * Получить сотрудника по телефону
     */
    Optional<Employee> getEmployeeByPhone(String phone);

    /**
     * Получить всех сотрудников с пагинацией
     */
    Page<Employee> getAllEmployees(Pageable pageable);

    /**
     * Получить всех сотрудников
     */
    List<Employee> getAllEmployees();

    /**
     * Получить сотрудников по отделу
     */
    List<Employee> getEmployeesByDepartment(Department department);

    /**
     * Получить сотрудников по статусу
     */
    List<Employee> getEmployeesByStatus(EmployeeStatus status);

    /**
     * Получить сотрудников по отделу и статусу
     */
    List<Employee> getEmployeesByDepartmentAndStatus(Department department, EmployeeStatus status);

    /**
     * Поиск сотрудников
     */
    Page<Employee> searchEmployees(String searchTerm, Pageable pageable);

    /**
     * Обновить сотрудника
     */
    Employee updateEmployee(Employee employee);

    /**
     * Изменить статус сотрудника
     */
    Employee updateEmployeeStatus(Long employeeId, EmployeeStatus newStatus);

    /**
     * Уволить сотрудника
     */
    Employee terminateEmployee(Long employeeId, String reason);

    /**
     * Удалить сотрудника
     */
    void deleteEmployee(Long employeeId);

    /**
     * Получить статистику сотрудников
     */
    EmployeeStatistics getEmployeeStatistics();

    /**
     * Получить активных флористов
     */
    List<Employee> getActiveFlorists();

    /**
     * Получить активных курьеров
     */
    List<Employee> getActiveCouriers();

    /**
     * Проверить существование email
     */
    boolean isEmailExists(String email);

    /**
     * Проверить существование телефона
     */
    boolean isPhoneExists(String phone);

    /**
     * Проверить существование email для другого сотрудника
     */
    boolean isEmailExistsForOther(String email, Long employeeId);

    /**
     * Проверить существование телефона для другого сотрудника
     */
    boolean isPhoneExistsForOther(String phone, Long employeeId);
}
