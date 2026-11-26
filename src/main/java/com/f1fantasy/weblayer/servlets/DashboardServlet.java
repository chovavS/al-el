package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.datatransferobjects.SessionUser;
import com.f1fantasy.models.Race;
import com.f1fantasy.models.User;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

/**
 * The player's home page: the season calendar, the next open race with the
 * player's current picks, and the points collected so far.
 */
@WebServlet("/dashboard")
public class DashboardServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        SessionUser sessionUser = currentUser(request);
        List<Race> races = services().getRaceService().findAll();
        request.setAttribute("races", races);

        Optional<User> profile = services().getProfileService().findById(sessionUser.getUserId());
        profile.ifPresent(user -> request.setAttribute("profile", user));

        Race nextOpenRace = races.stream()
                .filter(Race::isOpenForPredictions)
                .findFirst()
                .orElse(null);
        request.setAttribute("nextOpenRace", nextOpenRace);
        if (nextOpenRace != null) {
            request.setAttribute("myPredictions", services().getPredictionService()
                    .predictionViews(sessionUser.getUserId(), nextOpenRace.getRaceId()));
        }
        forward(request, response, "dashboard.jsp");
    }
}
