package com.omstu.lavanda.employee.exception;

/**
 * Исключение, выбрасываемое при попытке создать сотрудника с уже существующим email
 */
public class DuplicateEmailException extends RuntimeException {

    public DuplicateEmailException(String message) {
        super(message);
    }

    public DuplicateEmailException(String message, Throwable cause) {
        super(message, cause);
    }
}
