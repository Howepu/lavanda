package com.omstu.lavanda.finance.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PnLReportDto {

    private String period;
    private LocalDate periodStart;
    private LocalDate periodEnd;

    // Доходы
    private BigDecimal revenue;
    private Map<String, BigDecimal> revenueBreakdown;

    // Себестоимость
    private BigDecimal costOfGoodsSold;
    private BigDecimal grossProfit;
    private BigDecimal grossProfitMargin;

    // Расходы
    private BigDecimal operatingExpenses;
    private Map<String, BigDecimal> expenseBreakdown;

    // Прибыль
    private BigDecimal operatingProfit;
    private BigDecimal operatingProfitMargin;
    private BigDecimal taxes;
    private BigDecimal netProfit;
    private BigDecimal netProfitMargin;

    // Итоги
    private Integer totalTransactions;
    private BigDecimal averageTransactionValue;
}
