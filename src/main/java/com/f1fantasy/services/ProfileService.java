package com.f1fantasy.services;

import com.f1fantasy.dataaccessobjects.UserDao;
import com.f1fantasy.database.ConnectionProvider;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.models.User;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.Optional;

/**
 * Read-only player profile, used by the dashboard to show the current total.
 */
public final class ProfileService {

    private final ConnectionProvider connections;
    private final UserDao userDao;

    public ProfileService(ConnectionProvider connections, UserDao userDao) {
        this.connections = connections;
        this.userDao = userDao;
    }

    public Optional<User> findById(int userId) {
        try (Connection connection = connections.getConnection()) {
            return userDao.findById(connection, userId);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load the profile of user " + userId, cause);
        }
    }
}
