package com.f1fantasy.models;

/**
 * A player's guess that a given driver finishes a given session in a given position.
 */
public final class Prediction {

    private final int predictionId;
    private final int userId;
    private final int raceId;
    private final int driverId;
    private final SessionType sessionType;
    private final int predictedPosition;
    private final int pointsEarned;

    public Prediction(int predictionId,
                      int userId,
                      int raceId,
                      int driverId,
                      SessionType sessionType,
                      int predictedPosition,
                      int pointsEarned) {
        this.predictionId = predictionId;
        this.userId = userId;
        this.raceId = raceId;
        this.driverId = driverId;
        this.sessionType = sessionType;
        this.predictedPosition = predictedPosition;
        this.pointsEarned = pointsEarned;
    }

    public int getPredictionId() {
        return predictionId;
    }

    public int getUserId() {
        return userId;
    }

    public int getRaceId() {
        return raceId;
    }

    public int getDriverId() {
        return driverId;
    }

    public SessionType getSessionType() {
        return sessionType;
    }

    public int getPredictedPosition() {
        return predictedPosition;
    }

    public int getPointsEarned() {
        return pointsEarned;
    }

    @Override
    public String toString() {
        return "Prediction{raceId=" + raceId + ", session=" + sessionType
                + ", driverId=" + driverId + ", position=" + predictedPosition + '}';
    }
}
