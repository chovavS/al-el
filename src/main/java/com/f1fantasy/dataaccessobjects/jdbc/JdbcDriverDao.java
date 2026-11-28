package com.f1fantasy.dataaccessobjects.jdbc;

import com.f1fantasy.dataaccessobjects.DriverDao;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.models.Driver;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * JDBC implementation of {@link DriverDao}.
 */
public final class JdbcDriverDao implements DriverDao {

    private static final String COLUMNS = "driver_id, full_name, team, car_number, image_url";

    @Override
    public List<Driver> findAll(Connection connection) {
        String sql = "SELECT " + COLUMNS + " FROM drivers ORDER BY full_name";
        List<Driver> drivers = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet rows = statement.executeQuery()) {
            while (rows.next()) {
                drivers.add(mapDriver(rows));
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load drivers", cause);
        }
        return drivers;
    }

    @Override
    public Optional<Driver> findById(Connection connection, int driverId) {
        String sql = "SELECT " + COLUMNS + " FROM drivers WHERE driver_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, driverId);
            try (ResultSet rows = statement.executeQuery()) {
                return rows.next() ? Optional.of(mapDriver(rows)) : Optional.empty();
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load driver " + driverId, cause);
        }
    }

    @Override
    public Optional<Driver> findByFullName(Connection connection, String fullName) {
        String sql = "SELECT " + COLUMNS + " FROM drivers WHERE full_name = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, fullName);
            try (ResultSet rows = statement.executeQuery()) {
                return rows.next() ? Optional.of(mapDriver(rows)) : Optional.empty();
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load driver " + fullName, cause);
        }
    }

    @Override
    public int insert(Connection connection, Driver driver) {
        String sql = "INSERT INTO drivers (full_name, team, car_number, image_url) VALUES (?, ?, ?, ?)";
        try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setString(1, driver.getFullName());
            statement.setString(2, driver.getTeam());
            statement.setInt(3, driver.getCarNumber());
            statement.setString(4, driver.getImageUrl());
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) {
                    throw new DataAccessException("Insert succeeded but no driver_id was generated");
                }
                return keys.getInt(1);
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to create driver " + driver.getFullName(), cause);
        }
    }

    @Override
    public void update(Connection connection, Driver driver) {
        String sql = "UPDATE drivers SET full_name = ?, team = ?, car_number = ?, image_url = ? "
                + "WHERE driver_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, driver.getFullName());
            statement.setString(2, driver.getTeam());
            statement.setInt(3, driver.getCarNumber());
            statement.setString(4, driver.getImageUrl());
            statement.setInt(5, driver.getDriverId());
            if (statement.executeUpdate() == 0) {
                throw new DataAccessException("Driver " + driver.getDriverId() + " does not exist");
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to update driver " + driver.getDriverId(), cause);
        }
    }

    @Override
    public int deleteById(Connection connection, int driverId) {
        String sql = "DELETE FROM drivers WHERE driver_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, driverId);
            return statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to delete driver " + driverId, cause);
        }
    }

    private Driver mapDriver(ResultSet rows) throws SQLException {
        return new Driver(
                rows.getInt("driver_id"),
                rows.getString("full_name"),
                rows.getString("team"),
                rows.getInt("car_number"),
                rows.getString("image_url"));
    }
}
