package com.omstu.lavanda.employee.repository;

import com.omstu.lavanda.employee.model.TimeEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface TimeEntryRepository extends JpaRepository<TimeEntry, Long> {

    List<TimeEntry> findByEmployeeId(Long employeeId);

    List<TimeEntry> findByEmployeeIdAndWorkDateBetween(Long employeeId, LocalDate startDate, LocalDate endDate);

    Optional<TimeEntry> findByEmployeeIdAndWorkDate(Long employeeId, LocalDate workDate);

    @Query("SELECT te FROM TimeEntry te WHERE te.workDate BETWEEN :startDate AND :endDate")
    List<TimeEntry> findByDateRange(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(te.hoursWorked), 0) FROM TimeEntry te WHERE te.employee.id = :employeeId AND te.workDate BETWEEN :startDate AND :endDate")
    BigDecimal sumHoursWorkedByEmployeeAndDateRange(@Param("employeeId") Long employeeId,
                                                      @Param("startDate") LocalDate startDate,
                                                      @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(te.overtimeHours), 0) FROM TimeEntry te WHERE te.employee.id = :employeeId AND te.workDate BETWEEN :startDate AND :endDate")
    BigDecimal sumOvertimeHoursByEmployeeAndDateRange(@Param("employeeId") Long employeeId,
                                                        @Param("startDate") LocalDate startDate,
                                                        @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(COUNT(te), 0) FROM TimeEntry te WHERE te.employee.id = :employeeId AND te.isLate = true AND te.workDate BETWEEN :startDate AND :endDate")
    Long countLateEntriesByEmployeeAndDateRange(@Param("employeeId") Long employeeId,
                                                  @Param("startDate") LocalDate startDate,
                                                  @Param("endDate") LocalDate endDate);

    List<TimeEntry> findByIsLateTrueAndWorkDateBetween(LocalDate startDate, LocalDate endDate);
}
