package com.f1fantasy.services;

import com.f1fantasy.dataaccessobjects.DriverDao;
import com.f1fantasy.database.ConnectionProvider;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.Driver;
import com.f1fantasy.utilities.InputValidator;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;

/**
 * The driver roster used by the prediction form.
 */
public final class DriverService {

    private final ConnectionProvider connections;
    private final DriverDao driverDao;

    public DriverService(ConnectionProvider connections, DriverDao driverDao) {
        this.connections = connections;
        this.driverDao = driverDao;
    }

    public List<Driver> findAll() {
        try (Connection connection = connections.getConnection()) {
            return driverDao.findAll(connection);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load the drivers", cause);
        }
    }

    public int create(String rawFullName, String rawTeam, String rawCarNumber, String imageUrl)
            throws ValidationException {
        String fullName = InputValidator.requireText(rawFullName, "fullName", 3, 80);
        String team = InputValidator.requireText(rawTeam, "team", 2, 80);
        int carNumber = InputValidator.requireWholeNumber(rawCarNumber, "carNumber", 1, 99);
        String picture = imageUrl == null || imageUrl.isBlank() ? null : imageUrl.trim();

        Driver driver = new Driver(0, fullName, team, carNumber, picture);
        try (Connection connection = connections.getConnection()) {
            return driverDao.insert(connection, driver);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to create driver " + fullName, cause);
        }
    }
}
