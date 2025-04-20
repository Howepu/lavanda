package com.omstu.lavanda.employee.repository;

import com.omstu.lavanda.employee.model.Vacation;
import com.omstu.lavanda.employee.model.VacationStatus;
import com.omstu.lavanda.employee.model.VacationType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface VacationRepository extends JpaRepository<Vacation, Long> {

    List<Vacation> findByEmployeeId(Long employeeId);

    List<Vacation> findByEmployeeIdAndStatus(Long employeeId, VacationStatus status);

    List<Vacation> findByStatus(VacationStatus status);

    List<Vacation> findByVacationType(VacationType vacationType);

    @Query("SELECT v FROM Vacation v WHERE v.status = 'APPROVED' AND v.startDate <= :date AND v.endDate >= :date")
    List<Vacation> findActiveVacationsOnDate(@Param("date") LocalDate date);

    @Query("SELECT v FROM Vacation v WHERE v.employee.id = :employeeId AND v.status = 'APPROVED' " +
           "AND ((v.startDate <= :endDate AND v.endDate >= :startDate))")
    List<Vacation> findOverlappingVacations(@Param("employeeId") Long employeeId,
                                            @Param("startDate") LocalDate startDate,
                                            @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(v.totalDays), 0) FROM Vacation v WHERE v.employee.id = :employeeId " +
           "AND v.vacationType = :type AND v.status = 'APPROVED' AND YEAR(v.startDate) = :year")
    Integer sumVacationDaysByEmployeeAndYear(@Param("employeeId") Long employeeId,
                                               @Param("type") VacationType type,
                                               @Param("year") int year);

    @Query("SELECT v FROM Vacation v WHERE v.status = 'PENDING' ORDER BY v.createdAt ASC")
    List<Vacation> findPendingVacationsOrderByCreatedAt();

    List<Vacation> findByStartDateBetweenAndStatus(LocalDate startDate, LocalDate endDate, VacationStatus status);
}
