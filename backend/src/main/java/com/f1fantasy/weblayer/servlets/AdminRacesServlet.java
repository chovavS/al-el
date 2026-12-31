package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.Race;
import com.f1fantasy.models.RaceStatus;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.Optional;

/**
 * Admin screen for the race calendar: add a weekend, edit every field of an
 * existing one, delete it, or move it between OPEN, CLOSED and FINISHED.
 */
@WebServlet("/admin/races")
public class AdminRacesServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String rawEditId = request.getParameter("edit");
        if (rawEditId != null && !rawEditId.isBlank()) {
            try {
                Optional<Race> race = services().getRaceService().findById(readId(request, "edit"));
                if (race.isEmpty()) {
                    showErrorPage(request, response, HttpServletResponse.SC_NOT_FOUND, "This race does not exist.");
                    return;
                }
                request.setAttribute("editingRace", race.get());
            } catch (ValidationException invalidRequest) {
                showErrorPage(request, response, HttpServletResponse.SC_BAD_REQUEST, invalidRequest.getMessage());
                return;
            }
        }
        request.setAttribute("races", services().getRaceService().findAll());
        forward(request, response, "admin/races.jsp");
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String action = request.getParameter("action");
        try {
            if ("update".equals(action)) {
                services().getRaceService().update(readId(request, "raceId"),
                        request.getParameter("trackName"),
                        parseDateTime(request.getParameter("qualifyingDate"), "qualifyingDate"),
                        parseDateTime(request.getParameter("raceDate"), "raceDate"),
                        readStatus(request.getParameter("status")));
                flashMessage(request, "The race weekend was updated.");
            } else if ("delete".equals(action)) {
                services().getRaceService().delete(readId(request, "raceId"));
                flashMessage(request, "The race was deleted; predictions, results and totals were removed.");
            } else if ("status".equals(action)) {
                services().getRaceService().changeStatus(readId(request, "raceId"),
                        readStatus(request.getParameter("status")));
                flashMessage(request, "The race status was updated.");
            } else {
                services().getRaceService().create(request.getParameter("trackName"),
                        parseDateTime(request.getParameter("qualifyingDate"), "qualifyingDate"),
                        parseDateTime(request.getParameter("raceDate"), "raceDate"));
                flashMessage(request, "The race weekend was added.");
            }
        } catch (ValidationException invalidInput) {
            flashError(request, invalidInput.getMessage());
            if ("update".equals(action)) {
                redirect(request, response, "/admin/races?edit=" + request.getParameter("raceId"));
                return;
            }
        }
        redirect(request, response, "/admin/races");
    }

    private RaceStatus readStatus(String rawStatus) throws ValidationException {
        try {
            return RaceStatus.fromDatabase(rawStatus);
        } catch (IllegalArgumentException | NullPointerException unknownStatus) {
            throw new ValidationException("status", "Choose a valid race status.");
        }
    }

}
