package com.f1fantasy.services;

import com.f1fantasy.dataaccessobjects.RaceDao;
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
 * Race calendar: reading it for everybody, maintaining it for admins.
 */
public final class RaceService {

    private final ConnectionProvider connections;
    private final RaceDao raceDao;

    public RaceService(ConnectionProvider connections, RaceDao raceDao) {
        this.connections = connections;
        this.raceDao = raceDao;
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
        String trackName = InputValidator.requireText(rawTrackName, "trackName", 3, 120);
        if (qualifyingDate == null || raceDate == null) {
            throw new ValidationException("dates", "Both the qualifying and the race date are required.");
        }
        if (!raceDate.isAfter(qualifyingDate)) {
            throw new ValidationException("dates", "The race must take place after qualifying.");
        }
        Race race = new Race(0, trackName, qualifyingDate, raceDate, RaceStatus.OPEN);
        try (Connection connection = connections.getConnection()) {
            return raceDao.insert(connection, race);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to create race " + trackName, cause);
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
}
