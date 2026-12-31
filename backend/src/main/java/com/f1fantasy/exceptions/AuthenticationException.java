package com.f1fantasy.exceptions;

/**
 * Username / password combination was rejected. Deliberately carries no detail
 * about which part failed, so the login form cannot be used to enumerate users.
 */
public class AuthenticationException extends Exception {

    public AuthenticationException(String message) {
        super(message);
    }
}
