package com.f1fantasy.dataaccessobjects.jdbc;

import com.f1fantasy.dataaccessobjects.PredictionDao;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.models.Prediction;
import com.f1fantasy.models.SessionType;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * JDBC implementation of {@link PredictionDao}.
 */
public final class JdbcPredictionDao implements PredictionDao {

    private static final String COLUMNS =
            "prediction_id, user_id, race_id, driver_id, session_type, predicted_position, points_earned";

    @Override
    public List<Prediction> findByUserAndRace(Connection connection, int userId, int raceId) {
        String sql = "SELECT " + COLUMNS + " FROM predictions WHERE user_id = ? AND race_id = ? "
                + "ORDER BY session_type, predicted_position";
        return query(connection, sql, userId, raceId);
    }

    @Override
    public List<Prediction> findByRace(Connection connection, int raceId) {
        String sql = "SELECT " + COLUMNS + " FROM predictions WHERE race_id = ? ORDER BY user_id";
        return query(connection, sql, raceId);
    }

    @Override
    public boolean existsPosition(Connection connection, int userId, int raceId, SessionType sessionType, int position) {
        String sql = "SELECT 1 FROM predictions "
                + "WHERE user_id = ? AND race_id = ? AND session_type = ? AND predicted_position = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, userId);
            statement.setInt(2, raceId);
            statement.setString(3, sessionType.name());
            statement.setInt(4, position);
            try (ResultSet rows = statement.executeQuery()) {
                return rows.next();
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to check the prediction of position " + position, cause);
        }
    }

    @Override
    public int insert(Connection connection, Prediction prediction) {
        String sql = "INSERT INTO predictions "
                + "(user_id, race_id, driver_id, session_type, predicted_position, points_earned) "
                + "VALUES (?, ?, ?, ?, ?, ?)";
        try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setInt(1, prediction.getUserId());
            statement.setInt(2, prediction.getRaceId());
            statement.setInt(3, prediction.getDriverId());
            statement.setString(4, prediction.getSessionType().name());
            statement.setInt(5, prediction.getPredictedPosition());
            statement.setInt(6, prediction.getPointsEarned());
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) {
                    throw new DataAccessException("Insert succeeded but no prediction_id was generated");
                }
                return keys.getInt(1);
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to save the prediction", cause);
        }
    }

    @Override
    public void updatePoints(Connection connection, int predictionId, int points) {
        String sql = "UPDATE predictions SET points_earned = ? WHERE prediction_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, points);
            statement.setInt(2, predictionId);
            statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to store points of prediction " + predictionId, cause);
        }
    }

    @Override
    public int deleteByUserRaceSession(Connection connection, int userId, int raceId, SessionType sessionType) {
        String sql = "DELETE FROM predictions WHERE user_id = ? AND race_id = ? AND session_type = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, userId);
            statement.setInt(2, raceId);
            statement.setString(3, sessionType.name());
            return statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to replace the predictions of session " + sessionType, cause);
        }
    }

    @Override
    public int deleteByDriver(Connection connection, int driverId) {
        String sql = "DELETE FROM predictions WHERE driver_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, driverId);
            return statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to delete the predictions of driver " + driverId, cause);
        }
    }

    @Override
    public int deleteByRace(Connection connection, int raceId) {
        String sql = "DELETE FROM predictions WHERE race_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, raceId);
            return statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to delete the predictions of race " + raceId, cause);
        }
    }

    private List<Prediction> query(Connection connection, String sql, int... parameters) {
        List<Prediction> predictions = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            for (int index = 0; index < parameters.length; index++) {
                statement.setInt(index + 1, parameters[index]);
            }
            try (ResultSet rows = statement.executeQuery()) {
                while (rows.next()) {
                    predictions.add(mapPrediction(rows));
                }
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load predictions", cause);
        }
        return predictions;
    }

    private Prediction mapPrediction(ResultSet rows) throws SQLException {
        return new Prediction(
                rows.getInt("prediction_id"),
                rows.getInt("user_id"),
                rows.getInt("race_id"),
                rows.getInt("driver_id"),
                SessionType.fromDatabase(rows.getString("session_type")),
                rows.getInt("predicted_position"),
                rows.getInt("points_earned"));
    }
}
