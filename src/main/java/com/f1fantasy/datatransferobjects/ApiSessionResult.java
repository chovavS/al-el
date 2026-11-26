package com.f1fantasy.datatransferobjects;

import java.io.Serializable;

/**
 * One classified driver as returned by the external F1 API, normalised so the
 * rest of the application never depends on the provider's JSON shape.
 */
public final class ApiSessionResult implements Serializable {

    private static final long serialVersionUID = 1L;

    private final int position;
    private final String driverName;
    private final String team;

    public ApiSessionResult(int position, String driverName, String team) {
        this.position = position;
        this.driverName = driverName;
        this.team = team;
    }

    public int getPosition() {
        return position;
    }

    public String getDriverName() {
        return driverName;
    }

    public String getTeam() {
        return team;
    }

    @Override
    public String toString() {
        return position + ". " + driverName + " (" + team + ')';
    }
}
