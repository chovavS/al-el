package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.datatransferobjects.PositionSlot;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.OfficialResult;
import com.f1fantasy.models.Race;
import com.f1fantasy.models.SessionType;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Admin screen for official results: type the classification of the qualifying
 * and the race, then score every prediction of that race.
 */
@WebServlet("/admin/results")
public class AdminResultsServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setAttribute("races", services().getRaceService().findAll());
        String rawRaceId = request.getParameter("raceId");
        if (rawRaceId == null || rawRaceId.isBlank()) {
            forward(request, response, "admin/results.jsp");
            return;
        }
        try {
            int raceId = readId(request, "raceId");
            Optional<Race> race = services().getRaceService().findById(raceId);
            if (race.isEmpty()) {
                showErrorPage(request, response, HttpServletResponse.SC_NOT_FOUND, "This race does not exist.");
                return;
            }
            List<OfficialResult> results = services().getOfficialResultService().findByRace(raceId);
            request.setAttribute("selectedRace", race.get());
            request.setAttribute("drivers", services().getDriverService().findAll());
            request.setAttribute("qualifyingSlots", slotsFor(results, SessionType.QUALIFYING));
            request.setAttribute("raceSlots", slotsFor(results, SessionType.RACE));
            forward(request, response, "admin/results.jsp");
        } catch (ValidationException invalidRequest) {
            showErrorPage(request, response, HttpServletResponse.SC_BAD_REQUEST, invalidRequest.getMessage());
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String action = request.getParameter("action");
        try {
            int raceId = readId(request, "raceId");
            if ("save".equals(action)) {
                saveSession(raceId, request);
                flashMessage(request, "The official classification was saved.");
            } else if ("score".equals(action)) {
                flashMessage(request, describeScoring(raceId));
            } else {
                throw new ValidationException("action", "Unknown action.");
            }
        } catch (ValidationException invalidInput) {
            flashError(request, invalidInput.getMessage());
        }
        redirect(request, response, "/admin/results?raceId=" + request.getParameter("raceId"));
    }

    private void saveSession(int raceId, HttpServletRequest request) throws ValidationException {
        SessionType sessionType = SessionType.fromRequest(request.getParameter("session"));
        Map<Integer, Integer> driverByPosition = readPositions(request, "position_");
        services().getOfficialResultService().saveResults(raceId, sessionType, driverByPosition);
    }

    private String describeScoring(int raceId) throws ValidationException {
        var report = services().getScoringService().scoreRace(raceId);
        return "Scored " + report.getScoredPredictions() + " predictions, "
                + report.getPointsAwarded() + " points awarded.";
    }

    private List<PositionSlot> slotsFor(List<OfficialResult> results, SessionType sessionType) {
        Map<Integer, Integer> driverByPosition = new HashMap<>();
        for (OfficialResult result : results) {
            if (result.getSessionType() == sessionType) {
                driverByPosition.put(result.getActualPosition(), result.getDriverId());
            }
        }
        return PositionSlot.build(driverByPosition);
    }
}
