package com.omstu.lavanda.finance.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum TransactionType {
    INCOME("Доход", "Поступление денежных средств"),
    EXPENSE("Расход", "Списание денежных средств"),
    TRANSFER("Перевод", "Внутренний перевод между счетами"),
    REFUND("Возврат", "Возврат денежных средств");

    private final String displayName;
    private final String description;
}
