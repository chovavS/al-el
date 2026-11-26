package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.datatransferobjects.SessionUser;
import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.weblayer.applicationcontext.ApplicationContext;
import com.f1fantasy.weblayer.filters.AuthenticationFilter;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.Map;

/**
 * Common ground for every servlet: access to the services, the signed-in user,
 * view rendering and short-lived flash messages.
 * <p>
 * Keeping these helpers here means no servlet repeats session handling or
 * {@code getServletContext().getAttribute(...)} boilerplate.
 */
public abstract class BaseServlet extends HttpServlet {

    private static final String FLASH_MESSAGE = "flashMessage";
    private static final String FLASH_ERROR = "flashError";

    protected ApplicationContext services() {
        ApplicationContext context = (ApplicationContext) getServletContext()
                .getAttribute(ApplicationContext.SERVLET_CONTEXT_ATTRIBUTE);
        if (context == null) {
            throw new IllegalStateException("Application context is not initialized - check the startup log.");
        }
        return context;
    }

    protected SessionUser currentUser(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) {
            return null;
        }
        Object user = session.getAttribute(AuthenticationFilter.SESSION_USER_ATTRIBUTE);
        return user instanceof SessionUser sessionUser ? sessionUser : null;
    }

    /** Starts a brand new session after a successful login (prevents session fixation). */
    protected void signIn(HttpServletRequest request, SessionUser user) {
        HttpSession existingSession = request.getSession(false);
        if (existingSession != null) {
            existingSession.invalidate();
        }
        request.getSession(true).setAttribute(AuthenticationFilter.SESSION_USER_ATTRIBUTE, user);
    }

    protected void signOut(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }

    protected void forward(HttpServletRequest request, HttpServletResponse response, String viewName)
            throws ServletException, IOException {
        exposeFlashMessages(request);
        request.getRequestDispatcher("/WEB-INF/jspviews/" + viewName).forward(request, response);
    }

    protected void redirect(HttpServletRequest request, HttpServletResponse response, String path)
            throws IOException {
        response.sendRedirect(request.getContextPath() + path);
    }

    protected void flashMessage(HttpServletRequest request, String message) {
        request.getSession(true).setAttribute(FLASH_MESSAGE, message);
    }

    protected void flashError(HttpServletRequest request, String message) {
        request.getSession(true).setAttribute(FLASH_ERROR, message);
    }

    protected void showErrorPage(HttpServletRequest request, HttpServletResponse response,
                                 int statusCode, String message) throws ServletException, IOException {
        response.setStatus(statusCode);
        request.setAttribute("errorMessage", message);
        forward(request, response, "error-page.jsp");
    }

    protected int readId(HttpServletRequest request, String parameterName) throws ValidationException {
        String rawValue = request.getParameter(parameterName);
        if (rawValue == null || rawValue.isBlank()) {
            throw new ValidationException(parameterName, "Missing identifier.");
        }
        try {
            return Integer.parseInt(rawValue.trim());
        } catch (NumberFormatException cause) {
            throw new ValidationException(parameterName, "Invalid identifier.");
        }
    }

    /**
     * Reads {@code position_1 ... position_10} style parameters into a map.
     * Blank positions are skipped, so a partial prediction is still possible.
     *
     * @param parameterPrefix e.g. {@code "position_"} or {@code "result_"}
     */
    protected Map<Integer, Integer> readPositions(HttpServletRequest request, String parameterPrefix)
            throws ValidationException {
        Map<Integer, Integer> driverByPosition = new HashMap<>();
        for (int position = 1; position <= 10; position++) {
            String rawValue = request.getParameter(parameterPrefix + position);
            if (rawValue == null || rawValue.isBlank()) {
                continue;
            }
            driverByPosition.put(position, parseWholeNumber(rawValue, "Position " + position));
        }
        return driverByPosition;
    }

    private int parseWholeNumber(String rawValue, String fieldName) throws ValidationException {
        try {
            return Integer.parseInt(rawValue.trim());
        } catch (NumberFormatException cause) {
            throw new ValidationException(fieldName, "Not a valid selection.");
        }
    }

    protected LocalDateTime parseDateTime(String rawValue, String fieldName) throws ValidationException {
        if (rawValue == null || rawValue.isBlank()) {
            throw new ValidationException(fieldName, "Date and time are required.");
        }
        try {
            return LocalDateTime.parse(rawValue.trim());
        } catch (DateTimeParseException cause) {
            throw new ValidationException(fieldName, "Use the date/time picker (yyyy-MM-dd HH:mm).");
        }
    }

    private void exposeFlashMessages(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) {
            return;
        }
        moveToRequest(session, request, FLASH_MESSAGE);
        moveToRequest(session, request, FLASH_ERROR);
    }

    private void moveToRequest(HttpSession session, HttpServletRequest request, String attributeName) {
        Object value = session.getAttribute(attributeName);
        if (value != null) {
            request.setAttribute(attributeName, value);
            session.removeAttribute(attributeName);
        }
    }
}
