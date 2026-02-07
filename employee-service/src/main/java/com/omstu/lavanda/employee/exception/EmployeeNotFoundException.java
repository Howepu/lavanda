package com.omstu.lavanda.employee.exception;

/**
 * Исключение, выбрасываемое когда сотрудник не найден
 */
public class EmployeeNotFoundException extends RuntimeException {

    public EmployeeNotFoundException(String message) {
        super(message);
    }

    public EmployeeNotFoundException(String message, Throwable cause) {
        super(message, cause);
    }
}
