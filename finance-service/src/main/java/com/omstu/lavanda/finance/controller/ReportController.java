package com.omstu.lavanda.finance.controller;

import com.omstu.lavanda.finance.dto.DashboardStatsDto;
import com.omstu.lavanda.finance.dto.FinancialReportDto;
import com.omstu.lavanda.finance.dto.PnLReportDto;
import com.omstu.lavanda.finance.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@Slf4j
@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@Tag(name = "Financial Reports", description = "API для финансовой отчётности")
public class ReportController {

    private final ReportService reportService;

    @Operation(summary = "Получить статистику для дашборда")
    @GetMapping("/dashboard")
    public ResponseEntity<DashboardStatsDto> getDashboardStats() {
        return ResponseEntity.ok(reportService.getDashboardStats());
    }

    @Operation(summary = "P&L отчёт (Прибыли и убытки)")
    @GetMapping("/pnl")
    public ResponseEntity<PnLReportDto> getPnLReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(reportService.generatePnLReport(startDate, endDate));
    }

    @Operation(summary = "Ежемесячный отчёт")
    @GetMapping("/monthly/{year}/{month}")
    public ResponseEntity<FinancialReportDto> getMonthlyReport(
            @PathVariable int year,
            @PathVariable int month) {
        return ResponseEntity.ok(reportService.generateMonthlyReport(year, month));
    }

    @Operation(summary = "Ежеквартальный отчёт")
    @GetMapping("/quarterly/{year}/{quarter}")
    public ResponseEntity<FinancialReportDto> getQuarterlyReport(
            @PathVariable int year,
            @PathVariable int quarter) {
        return ResponseEntity.ok(reportService.generateQuarterlyReport(year, quarter));
    }

    @Operation(summary = "Ежегодный отчёт")
    @GetMapping("/yearly/{year}")
    public ResponseEntity<FinancialReportDto> getYearlyReport(@PathVariable int year) {
        return ResponseEntity.ok(reportService.generateYearlyReport(year));
    }
}
