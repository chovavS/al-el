package com.f1fantasy.dataaccessobjects.jdbc;

import com.f1fantasy.dataaccessobjects.UserDao;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.models.User;
import com.f1fantasy.models.UserCredential;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * JDBC implementation of {@link UserDao}.
 */
public final class JdbcUserDao implements UserDao {

    private static final String USER_COLUMNS = "user_id, username, email, total_points, is_admin";

    @Override
    public Optional<User> findById(Connection connection, int userId) {
        String sql = "SELECT " + USER_COLUMNS + " FROM users WHERE user_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, userId);
            try (ResultSet rows = statement.executeQuery()) {
                return rows.next() ? Optional.of(mapUser(rows)) : Optional.empty();
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load user " + userId, cause);
        }
    }

    @Override
    public Optional<UserCredential> findCredentialsByUsername(Connection connection, String username) {
        String sql = "SELECT user_id, username, password_hash, is_admin FROM users WHERE username = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, username);
            try (ResultSet rows = statement.executeQuery()) {
                if (!rows.next()) {
                    return Optional.empty();
                }
                return Optional.of(new UserCredential(
                        rows.getInt("user_id"),
                        rows.getString("username"),
                        rows.getString("password_hash"),
                        rows.getBoolean("is_admin")));
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load credentials for " + username, cause);
        }
    }

    @Override
    public boolean existsByUsername(Connection connection, String username) {
        return exists(connection, "SELECT 1 FROM users WHERE username = ?", username);
    }

    @Override
    public boolean existsByEmail(Connection connection, String email) {
        return exists(connection, "SELECT 1 FROM users WHERE email = ?", email);
    }

    private boolean exists(Connection connection, String sql, String value) {
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, value);
            try (ResultSet rows = statement.executeQuery()) {
                return rows.next();
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to check whether a user exists", cause);
        }
    }

    @Override
    public int insert(Connection connection, String username, String email, String passwordHash) {
        String sql = "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)";
        try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setString(1, username);
            statement.setString(2, email);
            statement.setString(3, passwordHash);
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) {
                    throw new DataAccessException("Insert succeeded but no user_id was generated");
                }
                return keys.getInt(1);
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to create user " + username, cause);
        }
    }

    @Override
    public void addPoints(Connection connection, int userId, int pointsDelta) {
        String sql = "UPDATE users SET total_points = GREATEST(total_points + ?, 0) WHERE user_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, pointsDelta);
            statement.setInt(2, userId);
            statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to update points of user " + userId, cause);
        }
    }

    @Override
    public List<User> findTopByPoints(Connection connection, int limit) {
        String sql = "SELECT " + USER_COLUMNS + " FROM users "
                + "ORDER BY total_points DESC, username ASC LIMIT ?";
        List<User> users = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, limit);
            try (ResultSet rows = statement.executeQuery()) {
                while (rows.next()) {
                    users.add(mapUser(rows));
                }
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load the leaderboard", cause);
        }
        return users;
    }

    @Override
    public void recalculateTotalPoints(Connection connection) {
        String sql = "UPDATE users SET total_points = COALESCE("
                + "(SELECT SUM(p.points_earned) FROM predictions p WHERE p.user_id = users.user_id), 0)";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to recalculate the players' totals", cause);
        }
    }

    private User mapUser(ResultSet rows) throws SQLException {
        return new User(
                rows.getInt("user_id"),
                rows.getString("username"),
                rows.getString("email"),
                rows.getInt("total_points"),
                rows.getBoolean("is_admin"));
    }
}
