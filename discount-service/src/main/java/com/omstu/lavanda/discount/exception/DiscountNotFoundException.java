package com.omstu.lavanda.discount.exception;

/**
 * Исключение, выбрасываемое когда скидка не найдена
 */
public class DiscountNotFoundException extends RuntimeException {

    public DiscountNotFoundException(String message) {
        super(message);
    }

    public DiscountNotFoundException(String message, Throwable cause) {
        super(message, cause);
    }

    public DiscountNotFoundException(Long id) {
        super("Скидка с ID " + id + " не найдена");
    }
}
