package com.f1fantasy.datatransferobjects;

/**
 * Summary returned after a race is scored, shown to the admin.
 */
public final class ScoringReport {

    private final int raceId;
    private final int scoredPredictions;
    private final int pointsAwarded;

    public ScoringReport(int raceId, int scoredPredictions, int pointsAwarded) {
        this.raceId = raceId;
        this.scoredPredictions = scoredPredictions;
        this.pointsAwarded = pointsAwarded;
    }

    public int getRaceId() {
        return raceId;
    }

    public int getScoredPredictions() {
        return scoredPredictions;
    }

    public int getPointsAwarded() {
        return pointsAwarded;
    }
}
