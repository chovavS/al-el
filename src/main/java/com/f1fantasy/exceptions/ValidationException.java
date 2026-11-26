package com.f1fantasy.exceptions;

/**
 * The user supplied input that breaks a business rule (empty field, position
 * outside 1-10, duplicate prediction). The message is safe to show in the UI.
 */
public class ValidationException extends Exception {

    private final String field;

    public ValidationException(String field, String message) {
        super(message);
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
