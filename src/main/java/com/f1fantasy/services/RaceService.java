package com.f1fantasy.services;

import com.f1fantasy.dataaccessobjects.OfficialResultDao;
import com.f1fantasy.dataaccessobjects.PredictionDao;
import com.f1fantasy.dataaccessobjects.RaceDao;
import com.f1fantasy.dataaccessobjects.UserDao;
import com.f1fantasy.database.ConnectionProvider;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.Race;
import com.f1fantasy.models.RaceStatus;
import com.f1fantasy.utilities.InputValidator;

import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Race calendar: reading it for everybody, full create / edit / delete control
 * for admins.
 */
public final class RaceService {

    private final ConnectionProvider connections;
    private final RaceDao raceDao;
    private final PredictionDao predictionDao;
    private final OfficialResultDao officialResultDao;
    private final UserDao userDao;

    public RaceService(ConnectionProvider connections, RaceDao raceDao, PredictionDao predictionDao,
                       OfficialResultDao officialResultDao, UserDao userDao) {
        this.connections = connections;
        this.raceDao = raceDao;
        this.predictionDao = predictionDao;
        this.officialResultDao = officialResultDao;
        this.userDao = userDao;
    }

    public List<Race> findAll() {
        try (Connection connection = connections.getConnection()) {
            return raceDao.findAll(connection);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load the race calendar", cause);
        }
    }

    public Optional<Race> findById(int raceId) {
        try (Connection connection = connections.getConnection()) {
            return raceDao.findById(connection, raceId);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load race " + raceId, cause);
        }
    }

    public int create(String rawTrackName, LocalDateTime qualifyingDate, LocalDateTime raceDate)
            throws ValidationException {
        Race race = validatedRace(0, rawTrackName, qualifyingDate, raceDate, RaceStatus.OPEN);
        try (Connection connection = connections.getConnection()) {
            return raceDao.insert(connection, race);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to create race " + race.getTrackName(), cause);
        }
    }

    public void update(int raceId, String rawTrackName, LocalDateTime qualifyingDate,
                       LocalDateTime raceDate, RaceStatus status) throws ValidationException {
        Race race = validatedRace(raceId, rawTrackName, qualifyingDate, raceDate, status);
        try (Connection connection = connections.getConnection()) {
            if (raceDao.findById(connection, raceId).isEmpty()) {
                throw new ValidationException("race", "Race not found.");
            }
            raceDao.update(connection, race);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to update race " + raceId, cause);
        }
    }

    /**
     * Deletes a race weekend together with its predictions and official results.
     * The rows are removed explicitly rather than left to a schema cascade, so the
     * delete behaves the same on databases that do not enforce foreign keys, and
     * every player's total is then rebuilt from the remaining predictions.
     */
    public void delete(int raceId) throws ValidationException {
        try (Connection connection = connections.getConnection()) {
            boolean autoCommit = connection.getAutoCommit();
            connection.setAutoCommit(false);
            try {
                if (raceDao.findById(connection, raceId).isEmpty()) {
                    throw new ValidationException("race", "Race not found.");
                }
                predictionDao.deleteByRace(connection, raceId);
                officialResultDao.deleteByRace(connection, raceId);
                raceDao.deleteById(connection, raceId);
                userDao.recalculateTotalPoints(connection);
                connection.commit();
            } catch (SQLException | RuntimeException | ValidationException cause) {
                rollbackQuietly(connection);
                throw cause;
            } finally {
                connection.setAutoCommit(autoCommit);
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to delete race " + raceId, cause);
        }
    }

    public void changeStatus(int raceId, RaceStatus status) throws ValidationException {
        try (Connection connection = connections.getConnection()) {
            if (raceDao.findById(connection, raceId).isEmpty()) {
                throw new ValidationException("race", "Race not found.");
            }
            raceDao.updateStatus(connection, raceId, status);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to change the status of race " + raceId, cause);
        }
    }

    private Race validatedRace(int raceId, String rawTrackName, LocalDateTime qualifyingDate,
                               LocalDateTime raceDate, RaceStatus status) throws ValidationException {
        String trackName = InputValidator.requireText(rawTrackName, "trackName", 3, 120);
        if (qualifyingDate == null || raceDate == null) {
            throw new ValidationException("dates", "Both the qualifying and the race date are required.");
        }
        if (!raceDate.isAfter(qualifyingDate)) {
            throw new ValidationException("dates", "The race must take place after qualifying.");
        }
        if (status == null) {
            throw new ValidationException("status", "Choose a valid race status.");
        }
        return new Race(raceId, trackName, qualifyingDate, raceDate, status);
    }

    private void rollbackQuietly(Connection connection) {
        try {
            connection.rollback();
        } catch (SQLException cause) {
            // The original failure is the one worth reporting.
        }
    }
}
