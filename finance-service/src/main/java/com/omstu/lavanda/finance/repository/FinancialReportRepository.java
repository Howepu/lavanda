package com.omstu.lavanda.finance.repository;

import com.omstu.lavanda.finance.model.FinancialReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface FinancialReportRepository extends JpaRepository<FinancialReport, Long> {

    Optional<FinancialReport> findByReportTypeAndPeriodStartAndPeriodEnd(FinancialReport.ReportType reportType, LocalDate periodStart, LocalDate periodEnd);

    List<FinancialReport> findByReportTypeOrderByPeriodStartDesc(FinancialReport.ReportType reportType);

    List<FinancialReport> findByPeriodStartBetweenOrderByPeriodStartDesc(LocalDate startDate, LocalDate endDate);

    @Query("SELECT r FROM FinancialReport r WHERE r.reportType = :type AND r.periodStart >= :startDate AND r.periodEnd <= :endDate ORDER BY r.periodStart DESC")
    List<FinancialReport> findByTypeAndDateRange(@Param("type") FinancialReport.ReportType type, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT r FROM FinancialReport r WHERE r.periodStart >= :startDate AND r.periodEnd <= :endDate ORDER BY r.periodStart DESC")
    List<FinancialReport> findByDateRange(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);
}
