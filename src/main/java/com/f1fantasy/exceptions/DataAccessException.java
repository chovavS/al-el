package com.f1fantasy.exceptions;

/**
 * Infrastructure failure while talking to the database (connection lost,
 * constraint violated, bad SQL). Wrapping {@link java.sql.SQLException} keeps
 * SQL details out of the servlets and gives callers one type to handle.
 */
public class DataAccessException extends RuntimeException {

    public DataAccessException(String message, Throwable cause) {
        super(message, cause);
    }

    public DataAccessException(String message) {
        super(message);
    }
}
