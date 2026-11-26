package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.RaceStatus;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.time.LocalDateTime;

/**
 * Admin screen for the race calendar: add a race weekend and move a race
 * between OPEN, CLOSED and FINISHED.
 */
@WebServlet("/admin/races")
public class AdminRacesServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setAttribute("races", services().getRaceService().findAll());
        forward(request, response, "admin/races.jsp");
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String action = request.getParameter("action");
        try {
            if ("create".equals(action)) {
                createRace(request);
            } else if ("status".equals(action)) {
                changeStatus(request);
            } else {
                throw new ValidationException("action", "Unknown action.");
            }
            flashMessage(request, "The race calendar was updated.");
        } catch (ValidationException invalidInput) {
            flashError(request, invalidInput.getMessage());
        }
        redirect(request, response, "/admin/races");
    }

    private void createRace(HttpServletRequest request) throws ValidationException {
        String trackName = request.getParameter("trackName");
        LocalDateTime qualifyingDate = parseDateTime(request.getParameter("qualifyingDate"), "qualifyingDate");
        LocalDateTime raceDate = parseDateTime(request.getParameter("raceDate"), "raceDate");
        services().getRaceService().create(trackName, qualifyingDate, raceDate);
    }

    private void changeStatus(HttpServletRequest request) throws ValidationException {
        int raceId = readId(request, "raceId");
        RaceStatus status;
        try {
            status = RaceStatus.fromDatabase(request.getParameter("status"));
        } catch (IllegalArgumentException | NullPointerException unknownStatus) {
            throw new ValidationException("status", "Choose a valid race status.");
        }
        services().getRaceService().changeStatus(raceId, status);
    }
}
