package com.omstu.lavanda.discount.exception;

/**
 * Исключение, выбрасываемое при недопустимых операциях со скидками
 */
public class DiscountOperationNotAllowedException extends RuntimeException {

    public DiscountOperationNotAllowedException(String message) {
        super(message);
    }

    public DiscountOperationNotAllowedException(String message, Throwable cause) {
        super(message, cause);
    }
}
