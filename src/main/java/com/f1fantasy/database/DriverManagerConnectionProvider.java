package com.f1fantasy.database;

import com.f1fantasy.configuration.AppConfig;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * {@link ConnectionProvider} backed by {@link DriverManager}.
 * <p>
 * Deliberately simple: a course project does not need a connection pool, and
 * every caller closes its connection with try-with-resources. Swapping in a
 * pooled implementation later changes this class only.
 */
public final class DriverManagerConnectionProvider implements ConnectionProvider {

    private final String url;
    private final String username;
    private final String password;

    public DriverManagerConnectionProvider(AppConfig config) {
        this.url = config.databaseUrl();
        this.username = config.databaseUser();
        this.password = config.databasePassword();
        loadDriver(config.databaseDriver());
    }

    private static void loadDriver(String driverClassName) {
        try {
            Class.forName(driverClassName);
        } catch (ClassNotFoundException cause) {
            throw new IllegalStateException("JDBC driver not found on the classpath: " + driverClassName, cause);
        }
    }

    @Override
    public Connection getConnection() throws SQLException {
        return DriverManager.getConnection(url, username, password);
    }
}
