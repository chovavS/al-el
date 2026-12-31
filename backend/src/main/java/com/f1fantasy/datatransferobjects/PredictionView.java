package com.f1fantasy.datatransferobjects;

import com.f1fantasy.models.SessionType;

import java.io.Serializable;

/**
 * Read-only row for the dashboard: a position, who the player picked, and the
 * points already earned. Keeps the JSP free of database lookups.
 */
public final class PredictionView implements Serializable {

    private static final long serialVersionUID = 1L;

    private final SessionType sessionType;
    private final int predictedPosition;
    private final String driverName;
    private final int pointsEarned;

    public PredictionView(SessionType sessionType, int predictedPosition, String driverName, int pointsEarned) {
        this.sessionType = sessionType;
        this.predictedPosition = predictedPosition;
        this.driverName = driverName;
        this.pointsEarned = pointsEarned;
    }

    public SessionType getSessionType() {
        return sessionType;
    }

    public String getSessionLabel() {
        return sessionType.getLabel();
    }

    public int getPredictedPosition() {
        return predictedPosition;
    }

    public String getDriverName() {
        return driverName;
    }

    public int getPointsEarned() {
        return pointsEarned;
    }
}
