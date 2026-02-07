package com.omstu.lavanda.employee.exception;

/**
 * Исключение, выбрасываемое при попытке создать сотрудника с уже существующим телефоном
 */
public class DuplicatePhoneException extends RuntimeException {

    public DuplicatePhoneException(String message) {
        super(message);
    }

    public DuplicatePhoneException(String message, Throwable cause) {
        super(message, cause);
    }
}
