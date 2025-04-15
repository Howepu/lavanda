package com.omstu.lavanda.finance.dto;

import com.omstu.lavanda.finance.model.FinancialReport;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FinancialReportDto {

    private Long id;
    private FinancialReport.ReportType reportType;
    private String reportTypeDisplayName;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    private BigDecimal totalIncome;
    private BigDecimal totalExpense;
    private BigDecimal grossProfit;
    private BigDecimal netProfit;
    private BigDecimal taxAmount;
    private BigDecimal profitMargin;
    private Integer orderCount;
    private BigDecimal averageOrderValue;
    private Map<String, BigDecimal> incomeByCategory;
    private Map<String, BigDecimal> expenseByCategory;
    private LocalDateTime createdAt;
}
