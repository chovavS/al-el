package com.f1fantasy.services;

import com.f1fantasy.dataaccessobjects.DriverDao;
import com.f1fantasy.dataaccessobjects.OfficialResultDao;
import com.f1fantasy.database.ConnectionProvider;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.Driver;
import com.f1fantasy.models.OfficialResult;
import com.f1fantasy.models.SessionType;
import com.f1fantasy.utilities.ScoringRules;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Maintains the official classification an admin types in by hand.
 * <p>
 * Saving a session always replaces its previous results, inside one
 * transaction, so the table can never hold a half-updated classification.
 */
public final class OfficialResultService {

    private final ConnectionProvider connections;
    private final OfficialResultDao officialResultDao;
    private final DriverDao driverDao;

    public OfficialResultService(ConnectionProvider connections,
                                 OfficialResultDao officialResultDao,
                                 DriverDao driverDao) {
        this.connections = connections;
        this.officialResultDao = officialResultDao;
        this.driverDao = driverDao;
    }

    public List<OfficialResult> findByRace(int raceId) {
        try (Connection connection = connections.getConnection()) {
            return officialResultDao.findByRace(connection, raceId);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load the official results of race " + raceId, cause);
        }
    }

    public void saveResults(int raceId, SessionType sessionType, Map<Integer, Integer> driverByPosition)
            throws ValidationException {
        validatePositions(driverByPosition);

        try (Connection connection = connections.getConnection()) {
            Set<Integer> knownDrivers = new HashSet<>();
            for (Driver driver : driverDao.findAll(connection)) {
                knownDrivers.add(driver.getDriverId());
            }
            for (Integer driverId : driverByPosition.values()) {
                if (!knownDrivers.contains(driverId)) {
                    throw new ValidationException("results", "Unknown driver selected.");
                }
            }

            boolean autoCommit = connection.getAutoCommit();
            connection.setAutoCommit(false);
            try {
                officialResultDao.deleteByRaceAndSession(connection, raceId, sessionType);
                List<OfficialResult> rows = toRows(raceId, sessionType, driverByPosition);
                for (OfficialResult row : rows) {
                    officialResultDao.insert(connection, row);
                }
                connection.commit();
            } catch (SQLException | RuntimeException cause) {
                rollbackQuietly(connection);
                throw cause;
            } finally {
                connection.setAutoCommit(autoCommit);
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to save the official results", cause);
        }
    }

    private void validatePositions(Map<Integer, Integer> driverByPosition) throws ValidationException {
        if (driverByPosition.isEmpty()) {
            throw new ValidationException("results", "Fill in at least one position.");
        }
        Set<Integer> uniqueDrivers = new HashSet<>();
        for (Map.Entry<Integer, Integer> entry : driverByPosition.entrySet()) {
            if (!ScoringRules.isPredictablePosition(entry.getKey())) {
                throw new ValidationException("results", "Positions must be between 1 and 10.");
            }
            if (entry.getValue() == null || entry.getValue() <= 0) {
                throw new ValidationException("results", "Choose a driver for position " + entry.getKey() + ".");
            }
            if (!uniqueDrivers.add(entry.getValue())) {
                throw new ValidationException("results", "Each driver can appear only once.");
            }
        }
    }

    private List<OfficialResult> toRows(int raceId, SessionType sessionType,
                                        Map<Integer, Integer> driverByPosition) {
        List<OfficialResult> rows = new ArrayList<>(driverByPosition.size());
        for (Map.Entry<Integer, Integer> entry : driverByPosition.entrySet()) {
            rows.add(new OfficialResult(0, raceId, entry.getValue(), sessionType, entry.getKey()));
        }
        return rows;
    }

    private void rollbackQuietly(Connection connection) {
        try {
            connection.rollback();
        } catch (SQLException cause) {
            // The original failure is the one worth reporting.
        }
    }
}
