package com.f1fantasy.models;

import java.io.Serializable;

/**
 * One row of the Top-10 table. The rank is computed when the board is built,
 * not stored in the database, so it is always consistent with the ordering.
 */
public final class LeaderboardEntry implements Serializable {

    private static final long serialVersionUID = 1L;

    private final int rank;
    private final String username;
    private final int totalPoints;

    public LeaderboardEntry(int rank, String username, int totalPoints) {
        this.rank = rank;
        this.username = username;
        this.totalPoints = totalPoints;
    }

    public int getRank() {
        return rank;
    }

    public String getUsername() {
        return username;
    }

    public int getTotalPoints() {
        return totalPoints;
    }

    @Override
    public String toString() {
        return "LeaderboardEntry{rank=" + rank + ", username='" + username + "', totalPoints=" + totalPoints + '}';
    }
}
