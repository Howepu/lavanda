package com.omstu.lavanda.finance.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;

@Getter
@RequiredArgsConstructor
public enum TaxType {
    VAT_20("НДС 20%", "Налог на добавленную стоимость", new BigDecimal("20")),
    VAT_10("НДС 10%", "Налог на добавленную стоимость (льготный)", new BigDecimal("10")),
    VAT_0("НДС 0%", "Налог на добавленную стоимость (экспорт)", new BigDecimal("0")),
    INCOME_TAX_6("УСН 6%", "Упрощённая система налогообложения (доходы)", new BigDecimal("6")),
    INCOME_TAX_15("УСН 15%", "Упрощённая система налогообложения (доходы минус расходы)", new BigDecimal("15")),
    PATENT("Патент", "Патентная система налогообложения", BigDecimal.ZERO),
    SELF_EMPLOYED("Самозанятость", "Налог на профессиональный доход", new BigDecimal("4.0"));

    private final String displayName;
    private final String description;
    private final BigDecimal rate;
}
