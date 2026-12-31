package com.f1fantasy.database;

import java.sql.Connection;
import java.sql.SQLException;

/**
 * The only abstraction the application knows about the database.
 * <p>
 * Business code depends on this interface (Dependency Inversion), so replacing
 * MySQL with another vendor means writing one new implementation and changing
 * nothing in the services.
 */
public interface ConnectionProvider {

    Connection getConnection() throws SQLException;
}
