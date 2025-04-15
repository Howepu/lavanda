package com.omstu.lavanda.finance.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardStatsDto {

    private BigDecimal todayIncome;
    private BigDecimal todayExpense;
    private BigDecimal todayProfit;

    private BigDecimal monthIncome;
    private BigDecimal monthExpense;
    private BigDecimal monthProfit;

    private BigDecimal quarterIncome;
    private BigDecimal quarterExpense;
    private BigDecimal quarterProfit;

    private BigDecimal yearIncome;
    private BigDecimal yearExpense;
    private BigDecimal yearProfit;

    private Map<String, BigDecimal> incomeByCategory;
    private Map<String, BigDecimal> expenseByCategory;

    private BigDecimal pendingTaxes;
    private BigDecimal paidTaxes;

    private Integer todayOrders;
    private Integer monthOrders;
    private BigDecimal averageOrderValue;
}
