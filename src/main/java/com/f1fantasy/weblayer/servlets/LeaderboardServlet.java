package com.f1fantasy.weblayer.servlets;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/**
 * The Top-10 page, rendered from application-scope services so every player
 * sees the same board.
 */
@WebServlet("/leaderboard")
public class LeaderboardServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setAttribute("leaderboard", services().getLeaderboardService().topPlayers());
        forward(request, response, "leaderboard.jsp");
    }
}
