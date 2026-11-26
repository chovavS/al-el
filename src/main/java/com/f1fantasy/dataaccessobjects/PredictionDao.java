package com.f1fantasy.dataaccessobjects;

import com.f1fantasy.models.Prediction;
import com.f1fantasy.models.SessionType;

import java.sql.Connection;
import java.util.List;

/**
 * Repository for the {@code predictions} table.
 */
public interface PredictionDao {

    List<Prediction> findByUserAndRace(Connection connection, int userId, int raceId);

    /** Every prediction of a race, all sessions - used by the scoring run. */
    List<Prediction> findByRace(Connection connection, int raceId);

    boolean existsPosition(Connection connection, int userId, int raceId, SessionType sessionType, int position);

    /** Inserts the prediction and returns the generated {@code prediction_id}. */
    int insert(Connection connection, Prediction prediction);

    void updatePoints(Connection connection, int predictionId, int points);

    /** Removes a player's picks for one session, e.g. before re-submitting them. */
    int deleteByUserRaceSession(Connection connection, int userId, int raceId, SessionType sessionType);
}
