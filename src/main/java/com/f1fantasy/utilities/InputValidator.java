package com.f1fantasy.utilities;

import com.f1fantasy.exceptions.ValidationException;

import java.util.regex.Pattern;

/**
 * Server-side validation of request parameters.
 * <p>
 * Client-side JavaScript gives fast feedback, but it can be bypassed, so every
 * rule is enforced here as well - and here is where it actually counts.
 */
public final class InputValidator {

    private static final Pattern USERNAME_PATTERN = Pattern.compile("^[A-Za-z0-9_]{3,50}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[A-Za-z]{2,}$");
    private static final int MIN_PASSWORD_LENGTH = 8;
    private static final int MAX_PASSWORD_LENGTH = 100;

    private InputValidator() {
    }

    public static String requireText(String value, String field, int minLength, int maxLength)
            throws ValidationException {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.isEmpty()) {
            throw new ValidationException(field, "This field is required.");
        }
        if (trimmed.length() < minLength) {
            throw new ValidationException(field, "Must be at least " + minLength + " characters long.");
        }
        if (trimmed.length() > maxLength) {
            throw new ValidationException(field, "Must be at most " + maxLength + " characters long.");
        }
        return trimmed;
    }

    public static String requireUsername(String value) throws ValidationException {
        String username = requireText(value, "username", 3, 50);
        if (!USERNAME_PATTERN.matcher(username).matches()) {
            throw new ValidationException("username", "Use 3-50 letters, digits or underscores.");
        }
        return username;
    }

    public static String requireEmail(String value) throws ValidationException {
        String email = requireText(value, "email", 5, 120);
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw new ValidationException("email", "Enter a valid e-mail address.");
        }
        return email.toLowerCase();
    }

    public static String requirePassword(String value) throws ValidationException {
        if (value == null || value.length() < MIN_PASSWORD_LENGTH) {
            throw new ValidationException("password", "Password must be at least " + MIN_PASSWORD_LENGTH + " characters.");
        }
        if (value.length() > MAX_PASSWORD_LENGTH) {
            throw new ValidationException("password", "Password must be at most " + MAX_PASSWORD_LENGTH + " characters.");
        }
        return value;
    }

    public static int requirePosition(String rawValue, String field) throws ValidationException {
        if (rawValue == null || rawValue.isBlank()) {
            throw new ValidationException(field, "Choose a position.");
        }
        int position;
        try {
            position = Integer.parseInt(rawValue.trim());
        } catch (NumberFormatException cause) {
            throw new ValidationException(field, "Position must be a whole number.");
        }
        if (!ScoringRules.isPredictablePosition(position)) {
            throw new ValidationException(field, "Position must be between "
                    + ScoringRules.MIN_POSITION + " and " + ScoringRules.MAX_POSITION + ".");
        }
        return position;
    }

    public static int requireWholeNumber(String rawValue, String field, int min, int max)
            throws ValidationException {
        if (rawValue == null || rawValue.isBlank()) {
            throw new ValidationException(field, "This field is required.");
        }
        int number;
        try {
            number = Integer.parseInt(rawValue.trim());
        } catch (NumberFormatException cause) {
            throw new ValidationException(field, "Must be a whole number.");
        }
        if (number < min || number > max) {
            throw new ValidationException(field, "Must be between " + min + " and " + max + ".");
        }
        return number;
    }
}
