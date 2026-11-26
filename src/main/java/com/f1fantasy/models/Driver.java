package com.f1fantasy.models;

import java.io.Serializable;

/**
 * A Formula 1 driver that players can predict.
 */
public final class Driver implements Serializable {

    private static final long serialVersionUID = 1L;

    private final int driverId;
    private final String fullName;
    private final String team;
    private final int carNumber;
    private final String imageUrl;

    public Driver(int driverId, String fullName, String team, int carNumber, String imageUrl) {
        this.driverId = driverId;
        this.fullName = fullName;
        this.team = team;
        this.carNumber = carNumber;
        this.imageUrl = imageUrl;
    }

    public int getDriverId() {
        return driverId;
    }

    public String getFullName() {
        return fullName;
    }

    public String getTeam() {
        return team;
    }

    public int getCarNumber() {
        return carNumber;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    @Override
    public String toString() {
        return "Driver{driverId=" + driverId + ", fullName='" + fullName + "', team='" + team + "'}";
    }
}
