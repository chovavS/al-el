package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.datatransferobjects.SessionUser;
import com.f1fantasy.models.Race;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.List;

/**
 * The admin console. Reaching this page at all already proves the visitor is an
 * administrator, because {@code /admin/*} is behind {@code AdminAuthorizationFilter}.
 */
@WebServlet("/admin")
public class AdminDashboardServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        SessionUser admin = currentUser(request);
        List<Race> races = services().getRaceService().findAll();

        request.setAttribute("adminName", admin.getUsername());
        request.setAttribute("driverCount", services().getDriverService().findAll().size());
        request.setAttribute("raceCount", races.size());
        request.setAttribute("openRaceCount", races.stream().filter(Race::isOpenForPredictions).count());
        request.setAttribute("nextRace", races.stream()
                .filter(Race::isOpenForPredictions)
                .findFirst()
                .orElse(null));
        forward(request, response, "admin/index.jsp");
    }
}
