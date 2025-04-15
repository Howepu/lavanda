package com.omstu.lavanda.finance.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum TransactionStatus {
    PENDING("Ожидает", "Транзакция ожидает обработки"),
    COMPLETED("Выполнена", "Транзакция успешно завершена"),
    CANCELLED("Отменена", "Транзакция отменена"),
    FAILED("Ошибка", "Транзакция завершилась с ошибкой");

    private final String displayName;
    private final String description;
}
