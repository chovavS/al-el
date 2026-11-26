package com.f1fantasy.services;

import com.f1fantasy.dataaccessobjects.UserDao;
import com.f1fantasy.database.ConnectionProvider;
import com.f1fantasy.exceptions.DataAccessException;
import com.f1fantasy.models.LeaderboardEntry;
import com.f1fantasy.models.User;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/**
 * Builds the Top-10 table. The rank is derived from the ordered result, so two
 * views of the same data can never disagree about who is first.
 */
public final class LeaderboardService {

    private final ConnectionProvider connections;
    private final UserDao userDao;
    private final int boardSize;

    public LeaderboardService(ConnectionProvider connections, UserDao userDao, int boardSize) {
        this.connections = connections;
        this.userDao = userDao;
        this.boardSize = boardSize;
    }

    public List<LeaderboardEntry> topPlayers() {
        try (Connection connection = connections.getConnection()) {
            List<User> users = userDao.findTopByPoints(connection, boardSize);
            List<LeaderboardEntry> board = new ArrayList<>(users.size());
            int rank = 1;
            for (User user : users) {
                board.add(new LeaderboardEntry(rank++, user.getUsername(), user.getTotalPoints()));
            }
            return board;
        } catch (SQLException cause) {
            throw new DataAccessException("Failed to build the leaderboard", cause);
        }
    }
}
