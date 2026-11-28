package com.f1fantasy.dataaccessobjects;

import com.f1fantasy.models.OfficialResult;
import com.f1fantasy.models.SessionType;

import java.sql.Connection;
import java.util.List;

/**
 * Repository for the {@code official_results} table.
 */
public interface OfficialResultDao {

    List<OfficialResult> findByRace(Connection connection, int raceId);

    /** Inserts the result and returns the generated {@code result_id}. */
    int insert(Connection connection, OfficialResult result);

    /** Clears a session before it is replaced with a fresh set of results. */
    int deleteByRaceAndSession(Connection connection, int raceId, SessionType sessionType);

    /** Removes every stored result of one driver, used when an admin deletes that driver. */
    int deleteByDriver(Connection connection, int driverId);

    /** Removes every stored result of one race, used when an admin deletes that race. */
    int deleteByRace(Connection connection, int raceId);
}
