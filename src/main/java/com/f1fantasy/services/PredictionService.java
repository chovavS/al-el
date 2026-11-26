package com.f1fantasy.services;

import com.f1fantasy.dataaccessobjects.DriverDao;
import com.f1fantasy.dataaccessobjects.PredictionDao;
import com.f1fantasy.dataaccessobjects.RaceDao;
import com.f1fantasy.database.ConnectionProvider;
import com.f1fantasy.datatransferobjects.PredictionView;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.Driver;
import com.f1fantasy.models.Prediction;
import com.f1fantasy.models.Race;
import com.f1fantasy.models.SessionType;
import com.f1fantasy.utilities.ScoringRules;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Accepts a player's top-10 prediction for one session of one race.
 * <p>
 * A prediction is replaced as a whole: either all ten positions are stored or
 * none, which is why the write runs inside a single transaction.
 */
public final class PredictionService {

    private final ConnectionProvider connections;
    private final PredictionDao predictionDao;
    private final RaceDao raceDao;
    private final DriverDao driverDao;

    public PredictionService(ConnectionProvider connections,
                             PredictionDao predictionDao,
                             RaceDao raceDao,
                             DriverDao driverDao) {
        this.connections = connections;
        this.predictionDao = predictionDao;
        this.raceDao = raceDao;
        this.driverDao = driverDao;
    }

    public List<Prediction> predictionsOf(int userId, int raceId) {
        try (Connection connection = connections.getConnection()) {
            return predictionDao.findByUserAndRace(connection, userId, raceId);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load your predictions", cause);
        }
    }

    /** Read-only summary for the dashboard: position, driver name and points. */
    public List<PredictionView> predictionViews(int userId, int raceId) {
        try (Connection connection = connections.getConnection()) {
            List<Prediction> predictions = predictionDao.findByUserAndRace(connection, userId, raceId);
            Map<Integer, String> driverNames = driverNamesById(connection);
            List<PredictionView> views = new ArrayList<>(predictions.size());
            for (Prediction prediction : predictions) {
                String driverName = driverNames.getOrDefault(prediction.getDriverId(), "Unknown driver");
                views.add(new PredictionView(prediction.getSessionType(), prediction.getPredictedPosition(),
                        driverName, prediction.getPointsEarned()));
            }
            return views;
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to build your prediction summary", cause);
        }
    }

    private Map<Integer, String> driverNamesById(Connection connection) {
        Map<Integer, String> names = new HashMap<>();
        for (Driver driver : driverDao.findAll(connection)) {
            names.put(driver.getDriverId(), driver.getFullName());
        }
        return names;
    }

    /**
     * @param driverByPosition position (1-10) mapped to the chosen driver id
     */
    public void submit(int userId, int raceId, SessionType sessionType, Map<Integer, Integer> driverByPosition)
            throws ValidationException {
        validateInput(driverByPosition);

        try (Connection connection = connections.getConnection()) {
            Race race = requireOpenRace(connection, raceId);
            ensureDriversExist(connection, driverByPosition);

            boolean autoCommit = connection.getAutoCommit();
            connection.setAutoCommit(false);
            try {
                predictionDao.deleteByUserRaceSession(connection, userId, raceId, sessionType);
                for (Map.Entry<Integer, Integer> pick : driverByPosition.entrySet()) {
                    Prediction prediction = new Prediction(
                            0, userId, race.getRaceId(), pick.getValue(), sessionType, pick.getKey(), 0);
                    predictionDao.insert(connection, prediction);
                }
                connection.commit();
            } catch (SQLException | RuntimeException cause) {
                rollbackQuietly(connection);
                throw cause;
            } finally {
                connection.setAutoCommit(autoCommit);
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to save your predictions", cause);
        }
    }

    private void validateInput(Map<Integer, Integer> driverByPosition) throws ValidationException {
        if (driverByPosition.isEmpty()) {
            throw new ValidationException("positions", "You must fill at least one position.");
        }
        Set<Integer> chosenDrivers = new HashSet<>();
        for (Map.Entry<Integer, Integer> pick : driverByPosition.entrySet()) {
            if (!ScoringRules.isPredictablePosition(pick.getKey())) {
                throw new ValidationException("positions", "Positions must be between "
                        + ScoringRules.MIN_POSITION + " and " + ScoringRules.MAX_POSITION + ".");
            }
            if (pick.getValue() == null || pick.getValue() <= 0) {
                throw new ValidationException("positions", "Choose a driver for position " + pick.getKey() + ".");
            }
            if (!chosenDrivers.add(pick.getValue())) {
                throw new ValidationException("positions", "Each driver can appear only once.");
            }
        }
    }

    private Race requireOpenRace(Connection connection, int raceId) throws ValidationException {
        Optional<Race> race = raceDao.findById(connection, raceId);
        if (race.isEmpty()) {
            throw new ValidationException("race", "Race not found.");
        }
        if (!race.get().isOpenForPredictions()) {
            throw new ValidationException("race", "Predictions for this race are closed.");
        }
        return race.get();
    }

    private void ensureDriversExist(Connection connection, Map<Integer, Integer> driverByPosition)
            throws ValidationException {
        Set<Integer> knownDrivers = new HashSet<>();
        for (Driver driver : driverDao.findAll(connection)) {
            knownDrivers.add(driver.getDriverId());
        }
        for (Integer driverId : driverByPosition.values()) {
            if (!knownDrivers.contains(driverId)) {
                throw new ValidationException("positions", "Unknown driver selected.");
            }
        }
    }

    private void rollbackQuietly(Connection connection) {
        try {
            connection.rollback();
        } catch (SQLException cause) {
            // Nothing useful can be done here; the original failure is what the user sees.
        }
    }
}
