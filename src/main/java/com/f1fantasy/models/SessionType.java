package com.f1fantasy.models;

/**
 * The two sessions a player predicts: the qualifying result and the race result.
 */
public enum SessionType {

    QUALIFYING("Qualifying"),
    RACE("Race");

    private final String label;

    SessionType(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public static SessionType fromRequest(String rawValue) {
        if (rawValue == null) {
            throw new IllegalArgumentException("Session type is required");
        }
        String normalized = rawValue.trim().toUpperCase();
        for (SessionType type : values()) {
            if (type.name().equals(normalized)) {
                return type;
            }
        }
        throw new IllegalArgumentException("Unknown session type: " + rawValue);
    }

    public static SessionType fromDatabase(String rawValue) {
        return SessionType.valueOf(rawValue.trim().toUpperCase());
    }
}
