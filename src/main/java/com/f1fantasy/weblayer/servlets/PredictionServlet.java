package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.datatransferobjects.PositionSlot;
import com.f1fantasy.datatransferobjects.SessionUser;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.Driver;
import com.f1fantasy.models.Prediction;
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
 * Renders the top-10 prediction form and stores what it submits.
 * <p>
 * Business rules are not re-implemented here: the servlet only converts HTTP
 * parameters into arguments and turns a {@link ValidationException} into a
 * readable message.
 */
@WebServlet("/predict")
public class PredictionServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        SessionUser sessionUser = currentUser(request);
        SessionType sessionType = readSessionType(request, SessionType.RACE);

        Optional<Race> race;
        try {
            race = services().getRaceService().findById(readRaceId(request));
        } catch (ValidationException invalidRequest) {
            showErrorPage(request, response, HttpServletResponse.SC_BAD_REQUEST, invalidRequest.getMessage());
            return;
        }
        if (race.isEmpty()) {
            showErrorPage(request, response, HttpServletResponse.SC_NOT_FOUND, "This race does not exist.");
            return;
        }
        if (!race.get().isOpenForPredictions()) {
            flashError(request, "Predictions for " + race.get().getTrackName() + " are closed.");
            redirect(request, response, "/dashboard");
            return;
        }

        List<Driver> drivers = services().getDriverService().findAll();
        request.setAttribute("race", race.get());
        request.setAttribute("sessionType", sessionType);
        request.setAttribute("drivers", drivers);
        request.setAttribute("slots", buildSlots(sessionUser.getUserId(), race.get().getRaceId(), sessionType));
        forward(request, response, "prediction-form.jsp");
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        SessionUser sessionUser = currentUser(request);
        SessionType sessionType = readSessionType(request, SessionType.RACE);
        try {
            int raceId = readRaceId(request);
            Map<Integer, Integer> driverByPosition = readPositions(request, "position_");
            services().getPredictionService()
                    .submit(sessionUser.getUserId(), raceId, sessionType, driverByPosition);
            flashMessage(request, "Your " + sessionType.getLabel().toLowerCase() + " prediction was saved.");
            redirect(request, response, "/dashboard");
        } catch (ValidationException invalidPrediction) {
            flashError(request, invalidPrediction.getMessage());
            redirect(request, response, "/predict?raceId=" + request.getParameter("raceId")
                    + "&session=" + sessionType.name());
        }
    }

    private List<PositionSlot> buildSlots(int userId, int raceId, SessionType sessionType) {
        Map<Integer, Integer> savedPicks = new HashMap<>();
        for (Prediction prediction : services().getPredictionService().predictionsOf(userId, raceId)) {
            if (prediction.getSessionType() == sessionType) {
                savedPicks.put(prediction.getPredictedPosition(), prediction.getDriverId());
            }
        }
        return PositionSlot.build(savedPicks);
    }

    private int readRaceId(HttpServletRequest request) throws ValidationException {
        String rawRaceId = request.getParameter("raceId");
        if (rawRaceId == null || rawRaceId.isBlank()) {
            throw new ValidationException("raceId", "Choose a race first.");
        }
        try {
            return Integer.parseInt(rawRaceId.trim());
        } catch (NumberFormatException cause) {
            throw new ValidationException("raceId", "Invalid race.");
        }
    }

    private SessionType readSessionType(HttpServletRequest request, SessionType fallback) {
        try {
            return SessionType.fromRequest(request.getParameter("session"));
        } catch (IllegalArgumentException ignored) {
            return fallback;
        }
    }
}
