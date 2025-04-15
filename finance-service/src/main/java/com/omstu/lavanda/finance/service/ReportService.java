package com.omstu.lavanda.finance.service;

import com.omstu.lavanda.finance.dto.DashboardStatsDto;
import com.omstu.lavanda.finance.dto.FinancialReportDto;
import com.omstu.lavanda.finance.dto.PnLReportDto;

import java.time.LocalDate;

public interface ReportService {

    DashboardStatsDto getDashboardStats();

    PnLReportDto generatePnLReport(LocalDate startDate, LocalDate endDate);

    FinancialReportDto generateMonthlyReport(int year, int month);

    FinancialReportDto generateQuarterlyReport(int year, int quarter);

    FinancialReportDto generateYearlyReport(int year);
}
