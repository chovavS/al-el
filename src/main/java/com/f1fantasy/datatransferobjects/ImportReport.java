package com.f1fantasy.datatransferobjects;

import java.util.List;

/**
 * Outcome of one API import run: how many rows were stored and which API driver
 * names could not be matched to a driver in our database.
 */
public final class ImportReport {

    private final int raceId;
    private final int importedRows;
    private final List<String> unmatchedDrivers;

    public ImportReport(int raceId, int importedRows, List<String> unmatchedDrivers) {
        this.raceId = raceId;
        this.importedRows = importedRows;
        this.unmatchedDrivers = List.copyOf(unmatchedDrivers);
    }

    public int getRaceId() {
        return raceId;
    }

    public int getImportedRows() {
        return importedRows;
    }

    public List<String> getUnmatchedDrivers() {
        return unmatchedDrivers;
    }

    public boolean isComplete() {
        return unmatchedDrivers.isEmpty();
    }
}
