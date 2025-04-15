package com.omstu.lavanda.finance.service.impl;

import com.omstu.lavanda.finance.dto.DashboardStatsDto;
import com.omstu.lavanda.finance.dto.FinancialReportDto;
import com.omstu.lavanda.finance.dto.PnLReportDto;
import com.omstu.lavanda.finance.model.FinancialReport;
import com.omstu.lavanda.finance.model.TransactionType;
import com.omstu.lavanda.finance.repository.FinancialReportRepository;
import com.omstu.lavanda.finance.repository.TaxRecordRepository;
import com.omstu.lavanda.finance.repository.TransactionRepository;
import com.omstu.lavanda.finance.service.ReportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class ReportServiceImpl implements ReportService {

    private final TransactionRepository transactionRepository;
    private final TaxRecordRepository taxRecordRepository;
    private final FinancialReportRepository financialReportRepository;

    @Override
    @Transactional(readOnly = true)
    public DashboardStatsDto getDashboardStats() {
        log.info("Получение статистики для дашборда");

        LocalDate today = LocalDate.now();
        LocalDate startOfMonth = today.withDayOfMonth(1);
        LocalDate startOfQuarter = today.withMonth(((today.getMonthValue() - 1) / 3) * 3 + 1).withDayOfMonth(1);
        LocalDate startOfYear = today.withDayOfYear(1);

        return DashboardStatsDto.builder()
                .todayIncome(transactionRepository.sumIncomeForPeriod(today, today))
                .todayExpense(transactionRepository.sumExpensesForPeriod(today, today))
                .monthIncome(transactionRepository.sumIncomeForPeriod(startOfMonth, today))
                .monthExpense(transactionRepository.sumExpensesForPeriod(startOfMonth, today))
                .quarterIncome(transactionRepository.sumIncomeForPeriod(startOfQuarter, today))
                .quarterExpense(transactionRepository.sumExpensesForPeriod(startOfQuarter, today))
                .yearIncome(transactionRepository.sumIncomeForPeriod(startOfYear, today))
                .yearExpense(transactionRepository.sumExpensesForPeriod(startOfYear, today))
                .pendingTaxes(BigDecimal.ZERO)
                .paidTaxes(BigDecimal.ZERO)
                .monthOrders(transactionRepository.countIncomeTransactions(startOfMonth, today).intValue())
                .averageOrderValue(BigDecimal.ZERO)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PnLReportDto generatePnLReport(LocalDate startDate, LocalDate endDate) {
        log.info("Генерация P&L отчёта за период {} - {}", startDate, endDate);

        BigDecimal revenue = transactionRepository.sumIncomeForPeriod(startDate, endDate);
        BigDecimal costOfGoodsSold = BigDecimal.ZERO; // TODO: получать из закупок
        BigDecimal grossProfit = revenue.subtract(costOfGoodsSold);
        BigDecimal operatingExpenses = transactionRepository.sumExpensesForPeriod(startDate, endDate);
        BigDecimal operatingProfit = grossProfit.subtract(operatingExpenses);
        BigDecimal taxes = transactionRepository.sumVatForPeriod(startDate, endDate);
        BigDecimal netProfit = operatingProfit.subtract(taxes);

        Long orderCount = transactionRepository.countIncomeTransactions(startDate, endDate);
        BigDecimal avgOrderValue = orderCount > 0 ? revenue.divide(BigDecimal.valueOf(orderCount), 2, RoundingMode.HALF_UP) : BigDecimal.ZERO;

        return PnLReportDto.builder()
                .period(startDate.toString() + " - " + endDate.toString())
                .periodStart(startDate)
                .periodEnd(endDate)
                .revenue(revenue)
                .costOfGoodsSold(costOfGoodsSold)
                .grossProfit(grossProfit)
                .grossProfitMargin(revenue.compareTo(BigDecimal.ZERO) > 0 ? grossProfit.multiply(new BigDecimal("100")).divide(revenue, 2, RoundingMode.HALF_UP) : BigDecimal.ZERO)
                .operatingExpenses(operatingExpenses)
                .expenseBreakdown(getExpenseBreakdown(startDate, endDate))
                .operatingProfit(operatingProfit)
                .operatingProfitMargin(revenue.compareTo(BigDecimal.ZERO) > 0 ? operatingProfit.multiply(new BigDecimal("100")).divide(revenue, 2, RoundingMode.HALF_UP) : BigDecimal.ZERO)
                .taxes(taxes)
                .netProfit(netProfit)
                .netProfitMargin(revenue.compareTo(BigDecimal.ZERO) > 0 ? netProfit.multiply(new BigDecimal("100")).divide(revenue, 2, RoundingMode.HALF_UP) : BigDecimal.ZERO)
                .totalTransactions(orderCount.intValue())
                .averageTransactionValue(avgOrderValue)
                .build();
    }

    private Map<String, BigDecimal> getExpenseBreakdown(LocalDate startDate, LocalDate endDate) {
        List<Object[]> results = transactionRepository.groupByCategoryAndSum(TransactionType.EXPENSE, startDate, endDate);
        Map<String, BigDecimal> breakdown = new HashMap<>();
        for (Object[] row : results) {
            String categoryName = row[1] != null ? (String) row[1] : "Без категории";
            BigDecimal amount = (BigDecimal) row[2];
            breakdown.put(categoryName, amount);
        }
        return breakdown;
    }

    @Override
    public FinancialReportDto generateMonthlyReport(int year, int month) {
        LocalDate startDate = LocalDate.of(year, month, 1);
        LocalDate endDate = startDate.with(TemporalAdjusters.lastDayOfMonth());
        return generateFinancialReport(startDate, endDate, FinancialReport.ReportType.MONTHLY);
    }

    @Override
    public FinancialReportDto generateQuarterlyReport(int year, int quarter) {
        int startMonth = (quarter - 1) * 3 + 1;
        LocalDate startDate = LocalDate.of(year, startMonth, 1);
        LocalDate endDate = startDate.plusMonths(2).with(TemporalAdjusters.lastDayOfMonth());
        return generateFinancialReport(startDate, endDate, FinancialReport.ReportType.QUARTERLY);
    }

    @Override
    public FinancialReportDto generateYearlyReport(int year) {
        LocalDate startDate = LocalDate.of(year, 1, 1);
        LocalDate endDate = LocalDate.of(year, 12, 31);
        return generateFinancialReport(startDate, endDate, FinancialReport.ReportType.YEARLY);
    }

    private FinancialReportDto generateFinancialReport(LocalDate startDate, LocalDate endDate, FinancialReport.ReportType reportType) {
        BigDecimal income = transactionRepository.sumIncomeForPeriod(startDate, endDate);
        BigDecimal expenses = transactionRepository.sumExpensesForPeriod(startDate, endDate);
        BigDecimal grossProfit = income.subtract(expenses);
        BigDecimal taxAmount = transactionRepository.sumVatForPeriod(startDate, endDate);
        BigDecimal netProfit = grossProfit.subtract(taxAmount);
        Long orderCount = transactionRepository.countIncomeTransactions(startDate, endDate);

        FinancialReport report = FinancialReport.builder()
                .reportType(reportType)
                .periodStart(startDate)
                .periodEnd(endDate)
                .totalIncome(income)
                .totalExpense(expenses)
                .grossProfit(grossProfit)
                .netProfit(netProfit)
                .taxAmount(taxAmount)
                .orderCount(orderCount.intValue())
                .averageOrderValue(orderCount > 0 ? income.divide(BigDecimal.valueOf(orderCount), 2, RoundingMode.HALF_UP) : BigDecimal.ZERO)
                .build();

        FinancialReport saved = financialReportRepository.save(report);

        return FinancialReportDto.builder()
                .id(saved.getId())
                .reportType(saved.getReportType())
                .reportTypeDisplayName(saved.getReportType().getDisplayName())
                .periodStart(saved.getPeriodStart())
                .periodEnd(saved.getPeriodEnd())
                .totalIncome(saved.getTotalIncome())
                .totalExpense(saved.getTotalExpense())
                .grossProfit(saved.getGrossProfit())
                .netProfit(saved.getNetProfit())
                .taxAmount(saved.getTaxAmount())
                .orderCount(saved.getOrderCount())
                .averageOrderValue(saved.getAverageOrderValue())
                .createdAt(saved.getCreatedAt())
                .build();
    }
}
