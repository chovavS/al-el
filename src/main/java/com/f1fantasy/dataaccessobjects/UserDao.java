package com.f1fantasy.dataaccessobjects;

import com.f1fantasy.models.User;
import com.f1fantasy.models.UserCredential;

import java.sql.Connection;
import java.util.List;
import java.util.Optional;

/**
 * Repository for the {@code users} table.
 * <p>
 * Every method receives the {@link Connection} from the caller. That way a
 * service can run several DAO calls inside one transaction, and the DAO itself
 * never decides when a transaction starts or ends.
 */
public interface UserDao {

    Optional<User> findById(Connection connection, int userId);

    Optional<UserCredential> findCredentialsByUsername(Connection connection, String username);

    boolean existsByUsername(Connection connection, String username);

    boolean existsByEmail(Connection connection, String email);

    /** Inserts a new player and returns the generated {@code user_id}. */
    int insert(Connection connection, String username, String email, String passwordHash);

    /** Adds (or subtracts, when negative) points, never letting the total drop below zero. */
    void addPoints(Connection connection, int userId, int pointsDelta);

    /** Highest scoring players first; ties resolved alphabetically for a stable order. */
    List<User> findTopByPoints(Connection connection, int limit);

    /** Rebuilds {@code total_points} from the scored predictions after rows were deleted. */
    void recalculateTotalPoints(Connection connection);
}
