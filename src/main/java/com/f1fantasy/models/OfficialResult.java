package com.f1fantasy.models;

/**
 * The real finishing order of a session, entered by an admin or imported from
 * the F1 API. Predictions are scored against these rows.
 */
public final class OfficialResult {

    private final int resultId;
    private final int raceId;
    private final int driverId;
    private final SessionType sessionType;
    private final int actualPosition;

    public OfficialResult(int resultId, int raceId, int driverId, SessionType sessionType, int actualPosition) {
        this.resultId = resultId;
        this.raceId = raceId;
        this.driverId = driverId;
        this.sessionType = sessionType;
        this.actualPosition = actualPosition;
    }

    public int getResultId() {
        return resultId;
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

    public int getActualPosition() {
        return actualPosition;
    }

    @Override
    public String toString() {
        return "OfficialResult{raceId=" + raceId + ", session=" + sessionType
                + ", driverId=" + driverId + ", position=" + actualPosition + '}';
    }
}
