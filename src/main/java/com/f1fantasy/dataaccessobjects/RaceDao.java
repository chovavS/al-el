package com.f1fantasy.dataaccessobjects;

import com.f1fantasy.models.Race;
import com.f1fantasy.models.RaceStatus;

import java.sql.Connection;
import java.util.List;
import java.util.Optional;

/**
 * Repository for the {@code races} table.
 */
public interface RaceDao {

    List<Race> findAll(Connection connection);

    Optional<Race> findById(Connection connection, int raceId);

    /** Inserts the race and returns the generated {@code race_id}. */
    int insert(Connection connection, Race race);

    void updateStatus(Connection connection, int raceId, RaceStatus status);
}
