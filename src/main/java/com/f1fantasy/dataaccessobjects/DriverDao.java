package com.f1fantasy.dataaccessobjects;

import com.f1fantasy.models.Driver;

import java.sql.Connection;
import java.util.List;
import java.util.Optional;

/**
 * Repository for the {@code drivers} table.
 */
public interface DriverDao {

    List<Driver> findAll(Connection connection);

    Optional<Driver> findById(Connection connection, int driverId);

    Optional<Driver> findByFullName(Connection connection, String fullName);

    /** Inserts the driver and returns the generated {@code driver_id}. */
    int insert(Connection connection, Driver driver);
}
