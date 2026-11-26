package com.f1fantasy.services;

import com.f1fantasy.dataaccessobjects.OfficialResultDao;
import com.f1fantasy.dataaccessobjects.PredictionDao;
import com.f1fantasy.dataaccessobjects.UserDao;
import com.f1fantasy.database.ConnectionProvider;
import com.f1fantasy.datatransferobjects.ScoringReport;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.OfficialResult;
import com.f1fantasy.models.Prediction;
import com.f1fantasy.models.SessionType;
import com.f1fantasy.utilities.ScoringRules;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Turns official results into player points.
 * <p>
 * The whole run is one transaction: either every prediction of the race is
 * re-scored and every total updated, or the database stays untouched. Re-running
 * it is safe because only the difference is added to {@code users.total_points}.
 */
public final class ScoringService {

    private final ConnectionProvider connections;
    private final PredictionDao predictionDao;
    private final OfficialResultDao officialResultDao;
    private final UserDao userDao;
    private final ScoringRules scoringRules;

    public ScoringService(ConnectionProvider connections,
                          PredictionDao predictionDao,
                          OfficialResultDao officialResultDao,
                          UserDao userDao,
                          ScoringRules scoringRules) {
        this.connections = connections;
        this.predictionDao = predictionDao;
        this.officialResultDao = officialResultDao;
        this.userDao = userDao;
        this.scoringRules = scoringRules;
    }

    public ScoringReport scoreRace(int raceId) throws ValidationException {
        try (Connection connection = connections.getConnection()) {
            boolean autoCommit = connection.getAutoCommit();
            connection.setAutoCommit(false);
            try {
                ScoringReport report = scoreWithinTransaction(connection, raceId);
                connection.commit();
                return report;
            } catch (SQLException | RuntimeException | ValidationException cause) {
                rollbackQuietly(connection);
                throw cause;
            } finally {
                connection.setAutoCommit(autoCommit);
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to score race " + raceId, cause);
        }
    }

    private ScoringReport scoreWithinTransaction(Connection connection, int raceId)
            throws ValidationException, SQLException {
        List<OfficialResult> results = officialResultDao.findByRace(connection, raceId);
        if (results.isEmpty()) {
            throw new ValidationException("results", "Enter the official results before scoring the race.");
        }
        Map<ResultKey, Integer> actualPositions = indexByDriverAndSession(results);

        List<Prediction> predictions = predictionDao.findByRace(connection, raceId);
        int awardedPoints = 0;
        for (Prediction prediction : predictions) {
            Integer actualPosition = actualPositions.get(
                    new ResultKey(prediction.getSessionType(), prediction.getDriverId()));
            int points = actualPosition == null
                    ? 0
                    : scoringRules.pointsFor(prediction.getPredictedPosition(), actualPosition);

            predictionDao.updatePoints(connection, prediction.getPredictionId(), points);
            userDao.addPoints(connection, prediction.getUserId(), points - prediction.getPointsEarned());
            awardedPoints += points;
        }
        return new ScoringReport(raceId, predictions.size(), awardedPoints);
    }

    private Map<ResultKey, Integer> indexByDriverAndSession(List<OfficialResult> results) {
        Map<ResultKey, Integer> index = new HashMap<>();
        for (OfficialResult result : results) {
            index.put(new ResultKey(result.getSessionType(), result.getDriverId()), result.getActualPosition());
        }
        return index;
    }

    private void rollbackQuietly(Connection connection) {
        try {
            connection.rollback();
        } catch (SQLException cause) {
            // Keeping the original exception is more useful than this one.
        }
    }

    /** Composite key: a driver finishes once per session. */
    private record ResultKey(SessionType sessionType, int driverId) {
    }
}
