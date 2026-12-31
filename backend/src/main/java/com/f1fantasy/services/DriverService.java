package com.f1fantasy.services;

import com.f1fantasy.dataaccessobjects.DriverDao;
import com.f1fantasy.dataaccessobjects.OfficialResultDao;
import com.f1fantasy.dataaccessobjects.PredictionDao;
import com.f1fantasy.dataaccessobjects.UserDao;
import com.f1fantasy.database.ConnectionProvider;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.Driver;
import com.f1fantasy.utilities.InputValidator;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

/**
 * The driver roster used by the prediction form, plus the admin's full
 * create / edit / delete control over it.
 */
public final class DriverService {

    private final ConnectionProvider connections;
    private final DriverDao driverDao;
    private final OfficialResultDao officialResultDao;
    private final PredictionDao predictionDao;
    private final UserDao userDao;

    public DriverService(ConnectionProvider connections,
                         DriverDao driverDao,
                         OfficialResultDao officialResultDao,
                         PredictionDao predictionDao,
                         UserDao userDao) {
        this.connections = connections;
        this.driverDao = driverDao;
        this.officialResultDao = officialResultDao;
        this.predictionDao = predictionDao;
        this.userDao = userDao;
    }

    public List<Driver> findAll() {
        try (Connection connection = connections.getConnection()) {
            return driverDao.findAll(connection);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load the drivers", cause);
        }
    }

    public Optional<Driver> findById(int driverId) {
        try (Connection connection = connections.getConnection()) {
            return driverDao.findById(connection, driverId);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load driver " + driverId, cause);
        }
    }

    public int create(String rawFullName, String rawTeam, String rawCarNumber, String imageUrl)
            throws ValidationException {
        Driver driver = validatedDriver(0, rawFullName, rawTeam, rawCarNumber, imageUrl);
        try (Connection connection = connections.getConnection()) {
            ensureNameIsFree(connection, driver);
            return driverDao.insert(connection, driver);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to create driver " + driver.getFullName(), cause);
        }
    }

    public void update(int driverId, String rawFullName, String rawTeam,
                       String rawCarNumber, String imageUrl) throws ValidationException {
        Driver driver = validatedDriver(driverId, rawFullName, rawTeam, rawCarNumber, imageUrl);
        try (Connection connection = connections.getConnection()) {
            if (driverDao.findById(connection, driverId).isEmpty()) {
                throw new ValidationException("driver", "Driver not found.");
            }
            ensureNameIsFree(connection, driver);
            driverDao.update(connection, driver);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to update driver " + driverId, cause);
        }
    }

    /**
     * Deletes a driver together with their results and predictions, then rebuilds
     * every player's total from the predictions that are left. All or nothing.
     */
    public void delete(int driverId) throws ValidationException {
        try (Connection connection = connections.getConnection()) {
            boolean autoCommit = connection.getAutoCommit();
            connection.setAutoCommit(false);
            try {
                if (driverDao.findById(connection, driverId).isEmpty()) {
                    throw new ValidationException("driver", "Driver not found.");
                }
                officialResultDao.deleteByDriver(connection, driverId);
                predictionDao.deleteByDriver(connection, driverId);
                driverDao.deleteById(connection, driverId);
                userDao.recalculateTotalPoints(connection);
                connection.commit();
            } catch (SQLException | RuntimeException | ValidationException cause) {
                rollbackQuietly(connection);
                throw cause;
            } finally {
                connection.setAutoCommit(autoCommit);
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to delete driver " + driverId, cause);
        }
    }

    private Driver validatedDriver(int driverId, String rawFullName, String rawTeam,
                                   String rawCarNumber, String imageUrl) throws ValidationException {
        String fullName = InputValidator.requireText(rawFullName, "fullName", 3, 80);
        String team = InputValidator.requireText(rawTeam, "team", 2, 80);
        int carNumber = InputValidator.requireWholeNumber(rawCarNumber, "carNumber", 1, 99);
        String picture = imageUrl == null || imageUrl.isBlank() ? null : imageUrl.trim();
        return new Driver(driverId, fullName, team, carNumber, picture);
    }

    private void ensureNameIsFree(Connection connection, Driver driver) throws ValidationException {
        Optional<Driver> existing = driverDao.findByFullName(connection, driver.getFullName());
        if (existing.isPresent() && existing.get().getDriverId() != driver.getDriverId()) {
            throw new ValidationException("fullName", "Another driver already uses this name.");
        }
    }

    private void rollbackQuietly(Connection connection) {
        try {
            connection.rollback();
        } catch (SQLException cause) {
            // The original failure is the one worth reporting.
        }
    }
}
