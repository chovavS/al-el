package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.datatransferobjects.ImportReport;
import com.f1fantasy.exceptions.ApiException;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.SessionType;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/**
 * Pulls one session's classification from the F1 API instead of typing it.
 * <p>
 * The result is reported honestly: if some API drivers are not in our roster,
 * the admin is told which ones instead of the import silently losing them.
 */
@WebServlet("/admin/import")
public class AdminImportServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        redirect(request, response, "/admin/results");
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String raceIdParameter = request.getParameter("raceId");
        try {
            int raceId = readId(request, "raceId");
            int season = readNumber(request, "season");
            int round = readNumber(request, "round");
            SessionType sessionType = SessionType.fromRequest(request.getParameter("session"));

            ImportReport report = services().getOfficialResultsImportService()
                    .importSession(raceId, season, round, sessionType);
            flashMessage(request, describe(report));
        } catch (ValidationException invalidInput) {
            flashError(request, invalidInput.getMessage());
        } catch (ApiException apiFailure) {
            flashError(request, apiFailure.getMessage());
        }
        redirect(request, response, "/admin/results?raceId=" + raceIdParameter);
    }

    private int readNumber(HttpServletRequest request, String parameterName) throws ValidationException {
        try {
            return Integer.parseInt(String.valueOf(request.getParameter(parameterName)).trim());
        } catch (NumberFormatException cause) {
            throw new ValidationException(parameterName, "Enter a whole number.");
        }
    }

    private String describe(ImportReport report) {
        String summary = report.getImportedRows() + " results imported.";
        if (report.isComplete()) {
            return summary;
        }
        return summary + " Not in the roster: " + String.join(", ", report.getUnmatchedDrivers())
                + ". Add them under Drivers and import again.";
    }
}
