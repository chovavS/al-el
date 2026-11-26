package com.f1fantasy.exceptions;

/**
 * The external F1 data provider could not be reached or returned something
 * that could not be parsed. The admin sees a clear message instead of a stack trace.
 */
public class ApiException extends RuntimeException {

    public ApiException(String message) {
        super(message);
    }

    public ApiException(String message, Throwable cause) {
        super(message, cause);
    }
}
