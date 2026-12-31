package com.f1fantasy.dataaccessobjects.jdbc;

import com.f1fantasy.dataaccessobjects.RaceDao;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.models.Race;
import com.f1fantasy.models.RaceStatus;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** JDBC implementation of {@link RaceDao}. */
public final class JdbcRaceDao implements RaceDao {

    private static final String COLUMNS = "race_id, track_name, qualifying_date, race_date, status";

    @Override
    public List<Race> findAll(Connection connection) {
        String sql = "SELECT " + COLUMNS + " FROM races ORDER BY race_date";
        List<Race> races = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet rows = statement.executeQuery()) {
            while (rows.next()) {
                races.add(mapRace(rows));
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load races", cause);
        }
        return races;
    }

    @Override
    public Optional<Race> findById(Connection connection, int raceId) {
        String sql = "SELECT " + COLUMNS + " FROM races WHERE race_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, raceId);
            try (ResultSet rows = statement.executeQuery()) {
                return rows.next() ? Optional.of(mapRace(rows)) : Optional.empty();
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to load race " + raceId, cause);
        }
    }

    @Override
    public int insert(Connection connection, Race race) {
        String sql = "INSERT INTO races (track_name, qualifying_date, race_date, status) VALUES (?, ?, ?, ?)";
        try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setString(1, race.getTrackName());
            statement.setTimestamp(2, Timestamp.valueOf(race.getQualifyingDate()));
            statement.setTimestamp(3, Timestamp.valueOf(race.getRaceDate()));
            statement.setString(4, race.getStatus().name());
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) {
                    throw new DataAccessException("Insert succeeded but no race_id was generated");
                }
                return keys.getInt(1);
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to create race " + race.getTrackName(), cause);
        }
    }

    @Override
    public void updateStatus(Connection connection, int raceId, RaceStatus status) {
        String sql = "UPDATE races SET status = ? WHERE race_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, status.name());
            statement.setInt(2, raceId);
            statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to update the status of race " + raceId, cause);
        }
    }

    @Override
    public void update(Connection connection, Race race) {
        String sql = "UPDATE races SET track_name = ?, qualifying_date = ?, race_date = ?, status = ? "
                + "WHERE race_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, race.getTrackName());
            statement.setTimestamp(2, Timestamp.valueOf(race.getQualifyingDate()));
            statement.setTimestamp(3, Timestamp.valueOf(race.getRaceDate()));
            statement.setString(4, race.getStatus().name());
            statement.setInt(5, race.getRaceId());
            if (statement.executeUpdate() == 0) {
                throw new DataAccessException("Race " + race.getRaceId() + " does not exist");
            }
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to update race " + race.getRaceId(), cause);
        }
    }

    @Override
    public int deleteById(Connection connection, int raceId) {
        String sql = "DELETE FROM races WHERE race_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, raceId);
            return statement.executeUpdate();
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to delete race " + raceId, cause);
        }
    }

    private Race mapRace(ResultSet rows) throws SQLException {
        return new Race(
                rows.getInt("race_id"),
                rows.getString("track_name"),
                toLocalDateTime(rows.getTimestamp("qualifying_date")),
                toLocalDateTime(rows.getTimestamp("race_date")),
                RaceStatus.fromDatabase(rows.getString("status")));
    }

    private LocalDateTime toLocalDateTime(Timestamp timestamp) {
        return timestamp == null ? null : timestamp.toLocalDateTime();
    }
}
