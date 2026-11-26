package com.f1fantasy.models;

/**
 * Lifecycle of a race weekend.
 * <ul>
 *   <li>{@code OPEN} - predictions are accepted</li>
 *   <li>{@code CLOSED} - the qualifying session has started, no more edits</li>
 *   <li>{@code FINISHED} - official results entered, race already scored</li>
 * </ul>
 */
public enum RaceStatus {

    OPEN,
    CLOSED,
    FINISHED;

    public static RaceStatus fromDatabase(String rawValue) {
        for (RaceStatus status : values()) {
            if (status.name().equalsIgnoreCase(rawValue)) {
                return status;
            }
        }
        throw new IllegalArgumentException("Unknown race status: " + rawValue);
    }

    public boolean acceptsPredictions() {
        return this == OPEN;
    }
}
