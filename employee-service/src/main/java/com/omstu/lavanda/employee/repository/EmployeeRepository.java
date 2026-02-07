package com.omstu.lavanda.employee.repository;

import com.omstu.lavanda.employee.model.Department;
import com.omstu.lavanda.employee.model.Employee;
import com.omstu.lavanda.employee.model.EmployeeStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * Репозиторий для работы с сотрудниками в LAVANDA ERP
 */
@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    /**
     * Найти сотрудника по email
     */
    Optional<Employee> findByEmail(String email);

    /**
     * Найти сотрудника по телефону
     */
    Optional<Employee> findByPhone(String phone);

    /**
     * Проверить существование email
     */
    boolean existsByEmail(String email);

    /**
     * Проверить существование телефона
     */
    boolean existsByPhone(String phone);

    /**
     * Найти сотрудников по отделу
     */
    List<Employee> findByDepartment(Department department);

    /**
     * Найти сотрудников по статусу
     */
    List<Employee> findByStatus(EmployeeStatus status);

    /**
     * Найти сотрудников по отделу и статусу
     */
    List<Employee> findByDepartmentAndStatus(Department department, EmployeeStatus status);

    /**
     * Найти сотрудников по должности
     */
    List<Employee> findByPositionContainingIgnoreCase(String position);

    /**
     * Найти активных сотрудников
     */
    @Query("SELECT e FROM Employee e WHERE e.status = 'ACTIVE'")
    List<Employee> findActiveEmployees();

    /**
     * Найти сотрудников в отпуске или на больничном
     */
    @Query("SELECT e FROM Employee e WHERE e.status IN ('ON_VACATION', 'SICK_LEAVE', 'MATERNITY_LEAVE')")
    List<Employee> findAbsentEmployees();

    /**
     * Найти сотрудников нанятых в определенный период
     */
    List<Employee> findByHireDateBetween(LocalDate startDate, LocalDate endDate);

    /**
     * Подсчитать сотрудников по статусу
     */
    Long countByStatus(EmployeeStatus status);

    /**
     * Подсчитать сотрудников по отделу
     */
    Long countByDepartment(Department department);

    /**
     * Подсчитать сотрудников по отделу и статусу
     */
    Long countByDepartmentAndStatus(Department department, EmployeeStatus status);

    /**
     * Подсчитать сотрудников нанятых в определенный период
     */
    Long countByHireDateBetween(LocalDate startDate, LocalDate endDate);

    /**
     * Получить общий фонд оплаты труда
     */
    @Query("SELECT COALESCE(SUM(e.salary), 0) FROM Employee e WHERE e.status != 'TERMINATED'")
    BigDecimal calculateTotalPayroll();

    /**
     * Получить среднюю зарплату
     */
    @Query("SELECT COALESCE(AVG(e.salary), 0) FROM Employee e WHERE e.status != 'TERMINATED'")
    BigDecimal calculateAverageSalary();

    /**
     * Получить общий фонд оплаты труда по отделу
     */
    @Query("SELECT COALESCE(SUM(e.salary), 0) FROM Employee e WHERE e.department = :department AND e.status != 'TERMINATED'")
    BigDecimal calculatePayrollByDepartment(@Param("department") Department department);

    /**
     * Поиск сотрудников по имени, должности или email
     */
    @Query("SELECT e FROM Employee e WHERE " +
           "LOWER(e.fullName) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
           "LOWER(e.position) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
           "LOWER(e.email) LIKE LOWER(CONCAT('%', :searchTerm, '%'))")
    Page<Employee> searchEmployees(@Param("searchTerm") String searchTerm, Pageable pageable);

    /**
     * Найти сотрудников с зарплатой в диапазоне
     */
    List<Employee> findBySalaryBetween(BigDecimal minSalary, BigDecimal maxSalary);

    /**
     * Найти флористов (сотрудников производственного отдела)
     */
    @Query("SELECT e FROM Employee e WHERE e.department = 'PRODUCTION' AND e.status = 'ACTIVE'")
    List<Employee> findActiveFlorists();

    /**
     * Найти курьеров (сотрудников отдела доставки)
     */
    @Query("SELECT e FROM Employee e WHERE e.department = 'DELIVERY' AND e.status = 'ACTIVE'")
    List<Employee> findActiveCouriers();
}
