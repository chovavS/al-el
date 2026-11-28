package com.f1fantasy.models;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * A Grand Prix weekend. Dates are typed as {@link LocalDateTime} and the status
 * as an enum, so no string comparisons appear in the business logic.
 */
public final class Race implements Serializable {

    private static final long serialVersionUID = 1L;

    private static final DateTimeFormatter DISPLAY_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final DateTimeFormatter INPUT_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm");

    private final int raceId;
    private final String trackName;
    private final LocalDateTime qualifyingDate;
    private final LocalDateTime raceDate;
    private final RaceStatus status;

    public Race(int raceId, String trackName, LocalDateTime qualifyingDate, LocalDateTime raceDate, RaceStatus status) {
        this.raceId = raceId;
        this.trackName = trackName;
        this.qualifyingDate = qualifyingDate;
        this.raceDate = raceDate;
        this.status = status;
    }

    public int getRaceId() {
        return raceId;
    }

    public String getTrackName() {
        return trackName;
    }

    public LocalDateTime getQualifyingDate() {
        return qualifyingDate;
    }

    public LocalDateTime getRaceDate() {
        return raceDate;
    }

    public RaceStatus getStatus() {
        return status;
    }

    public boolean isOpenForPredictions() {
        return status.acceptsPredictions();
    }

    public String getQualifyingDateDisplay() {
        return display(qualifyingDate);
    }

    public String getRaceDateDisplay() {
        return display(raceDate);
    }

    /** Value for an {@code <input type="datetime-local">}, e.g. 2026-03-08T15:00. */
    public String getQualifyingDateInput() {
        return inputValue(qualifyingDate);
    }

    /** Value for an {@code <input type="datetime-local">}, e.g. 2026-03-08T18:00. */
    public String getRaceDateInput() {
        return inputValue(raceDate);
    }

    public String getStatusLabel() {
        return status.name().charAt(0) + status.name().substring(1).toLowerCase();
    }

    private String display(LocalDateTime moment) {
        return moment == null ? "-" : moment.format(DISPLAY_FORMAT);
    }

    private String inputValue(LocalDateTime moment) {
        return moment == null ? "" : moment.format(INPUT_FORMAT);
    }

    @Override
    public String toString() {
        return "Race{raceId=" + raceId + ", trackName='" + trackName + "', status=" + status + '}';
    }
}
