package com.f1fantasy.utilities;

/**
 * The point table of the league, in one place.
 * <p>
 * If the lecturer changes the rules, this class changes and nothing else:
 * the scoring service asks it for points and never hard-codes a number.
 */
public final class ScoringRules {

    /** Positions 1-10 are the ones a player predicts. */
    public static final int MIN_POSITION = 1;
    public static final int MAX_POSITION = 10;

    private static final int EXACT_HIT_POINTS = 10;
    private static final int ONE_OFF_POINTS = 5;
    private static final int TWO_OFF_POINTS = 2;
    private static final int MISS_POINTS = 0;

    public static boolean isPredictablePosition(int position) {
        return position >= MIN_POSITION && position <= MAX_POSITION;
    }

    /**
     * Points for guessing {@code predictedPosition} when the driver actually
     * finished at {@code actualPosition}.
     */
    public int pointsFor(int predictedPosition, int actualPosition) {
        if (!isPredictablePosition(predictedPosition) || !isPredictablePosition(actualPosition)) {
            return MISS_POINTS;
        }
        int distance = Math.abs(predictedPosition - actualPosition);
        if (distance == 0) {
            return EXACT_HIT_POINTS;
        }
        if (distance == 1) {
            return ONE_OFF_POINTS;
        }
        if (distance == 2) {
            return TWO_OFF_POINTS;
        }
        return MISS_POINTS;
    }

    public int maxPointsPerSession() {
        return EXACT_HIT_POINTS * MAX_POSITION;
    }
}
