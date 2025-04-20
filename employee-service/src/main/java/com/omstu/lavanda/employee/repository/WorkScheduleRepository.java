package com.omstu.lavanda.employee.repository;

import com.omstu.lavanda.employee.model.WorkSchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface WorkScheduleRepository extends JpaRepository<WorkSchedule, Long> {

    List<WorkSchedule> findByEmployeeId(Long employeeId);

    List<WorkSchedule> findByEmployeeIdAndWorkDateBetween(Long employeeId, LocalDate startDate, LocalDate endDate);

    List<WorkSchedule> findByWorkDateBetween(LocalDate startDate, LocalDate endDate);

    @Query("SELECT ws FROM WorkSchedule ws WHERE ws.employee.id IN :employeeIds AND ws.workDate BETWEEN :startDate AND :endDate")
    List<WorkSchedule> findByEmployeeIdsAndDateRange(@Param("employeeIds") List<Long> employeeIds,
                                                     @Param("startDate") LocalDate startDate,
                                                     @Param("endDate") LocalDate endDate);

    @Query("SELECT ws FROM WorkSchedule ws WHERE ws.employee.department = :department AND ws.workDate BETWEEN :startDate AND :endDate")
    List<WorkSchedule> findByDepartmentAndDateRange(@Param("department") com.omstu.lavanda.employee.model.Department department,
                                                      @Param("startDate") LocalDate startDate,
                                                      @Param("endDate") LocalDate endDate);

    boolean existsByEmployeeIdAndWorkDate(Long employeeId, LocalDate workDate);
}
