package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.models.LeaderboardEntry;
import com.google.gson.Gson;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.io.PrintWriter;
import java.util.List;

/**
 * Read-only JSON API for the Top-10 board: {@code GET /api/leaderboard}.
 * <p>
 * Returns data transfer objects only - never a database row or a password hash.
 */
@WebServlet("/api/leaderboard")
public class LeaderboardApiServlet extends BaseServlet {

    private final Gson gson = new Gson();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        List<LeaderboardEntry> board = services().getLeaderboardService().topPlayers();
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");
        try (PrintWriter writer = response.getWriter()) {
            writer.write(gson.toJson(board));
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.sendError(HttpServletResponse.SC_METHOD_NOT_ALLOWED, "The leaderboard API is read-only.");
    }
}
