package com.f1fantasy.services;

import com.f1fantasy.dataaccessobjects.UserDao;
import com.f1fantasy.database.ConnectionProvider;
import com.f1fantasy.datatransferobjects.SessionUser;
import com.f1fantasy.exceptions.AuthenticationException;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.UserCredential;
import com.f1fantasy.utilities.InputValidator;
import com.f1fantasy.utilities.PasswordHasher;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.Optional;

/**
 * Registration and login. Knows the rules of authentication and nothing about
 * HTTP: the servlets translate the results into a redirect or a message.
 */
public final class AuthService {

    private final ConnectionProvider connections;
    private final UserDao userDao;
    private final PasswordHasher passwordHasher;

    public AuthService(ConnectionProvider connections, UserDao userDao, PasswordHasher passwordHasher) {
        this.connections = connections;
        this.userDao = userDao;
        this.passwordHasher = passwordHasher;
    }

    public SessionUser register(String rawUsername, String rawEmail, String rawPassword) throws ValidationException {
        String username = InputValidator.requireUsername(rawUsername);
        String email = InputValidator.requireEmail(rawEmail);
        String password = InputValidator.requirePassword(rawPassword);

        try (Connection connection = connections.getConnection()) {
            if (userDao.existsByUsername(connection, username)) {
                throw new ValidationException("username", "This username is already taken.");
            }
            if (userDao.existsByEmail(connection, email)) {
                throw new ValidationException("email", "This e-mail is already registered.");
            }
            String passwordHash = passwordHasher.hash(password);
            int userId = userDao.insert(connection, username, email, passwordHash);
            return new SessionUser(userId, username, false);
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to register a new user", cause);
        }
    }

    public SessionUser login(String rawUsername, String rawPassword)
            throws AuthenticationException, ValidationException {
        String username = InputValidator.requireText(rawUsername, "username", 1, 50);
        String password = InputValidator.requireText(rawPassword, "password", 1, 100);

        try (Connection connection = connections.getConnection()) {
            Optional<UserCredential> credential = userDao.findCredentialsByUsername(connection, username);
            if (credential.isEmpty() || !passwordHasher.matches(password, credential.get().getPasswordHash())) {
                throw new AuthenticationException("Wrong username or password.");
            }
            UserCredential verified = credential.get();
            return new SessionUser(verified.getUserId(), verified.getUsername(), verified.isAdmin());
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to authenticate the user", cause);
        }
    }
}
