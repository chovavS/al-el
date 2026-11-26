package com.f1fantasy.f1api;

import com.f1fantasy.datatransferobjects.ApiSessionResult;
import com.f1fantasy.models.SessionType;

import java.util.List;

/**
 * Port to an external Formula 1 data source (Jolpica / OpenF1).
 * <p>
 * The application depends on this interface, not on the HTTP client, so the
 * provider can be replaced - or faked in a test - without touching any service.
 */
public interface F1ResultsProvider {

    /**
     * @param season  championship year, e.g. 2025
     * @param round   round number within the season, 1-based
     * @param session which classification to read
     * @return the classified drivers in finishing order
     */
    List<ApiSessionResult> fetchSessionResults(int season, int round, SessionType session);
}
