package com.f1fantasy.dataaccessobjects.jdbc;

import com.f1fantasy.dataaccessobjects.OfficialResultDao;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.models.OfficialResult;
import com.f1fantasy.models.SessionType;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/** JDBC implementation of {@link OfficialResultDao}. */
public final class JdbcOfficialResultDao implements OfficialResultDao {

    private static final String COLUMNS = "result_id, race_id, driver_id, session_type, actual_position";

    @Override
    public List<OfficialResult> findByRace(Connection connection, int raceId) {
        String sql = "SELECT " + COLUMNS + " FROM official_results WHERE race_id = ? "
                + "ORDER BY session_type, actual_position";
        List<OfficialResult> results = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, raceId);
            try (ResultSet rows = statement.executeQuery()) {
                while (rows.next()) {
                    results.add(mapResult(rows));
                }
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load official results of race " + raceId, cause);
        }
        return results;
    }

    @Override
    public int insert(Connection connection, OfficialResult result) {
        String sql = "INSERT INTO official_results (race_id, driver_id, session_type, actual_position) "
                + "VALUES (?, ?, ?, ?)";
        try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setInt(1, result.getRaceId());
            statement.setInt(2, result.getDriverId());
            statement.setString(3, result.getSessionType().name());
            statement.setInt(4, result.getActualPosition());
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) {
                    throw new DataAccessException("Insert succeeded but no result_id was generated");
                }
                return keys.getInt(1);
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to save an official result", cause);
        }
    }

    @Override
    public int deleteByRaceAndSession(Connection connection, int raceId, SessionType sessionType) {
        String sql = "DELETE FROM official_results WHERE race_id = ? AND session_type = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, raceId);
            statement.setString(2, sessionType.name());
            return statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to clear the results of race " + raceId, cause);
        }
    }

    @Override
    public int deleteByDriver(Connection connection, int driverId) {
        String sql = "DELETE FROM official_results WHERE driver_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, driverId);
            return statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to delete the results of driver " + driverId, cause);
        }
    }

    @Override
    public int deleteByRace(Connection connection, int raceId) {
        String sql = "DELETE FROM official_results WHERE race_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, raceId);
            return statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to delete the results of race " + raceId, cause);
        }
    }

    private OfficialResult mapResult(ResultSet rows) throws SQLException {
        return new OfficialResult(
                rows.getInt("result_id"),
                rows.getInt("race_id"),
                rows.getInt("driver_id"),
                SessionType.fromDatabase(rows.getString("session_type")),
                rows.getInt("actual_position"));
    }
}
