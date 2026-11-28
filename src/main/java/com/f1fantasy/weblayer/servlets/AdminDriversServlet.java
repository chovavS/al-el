package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.exceptions.ValidationException;
import com.f1fantasy.models.Driver;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.Optional;

/**
 * Admin screen for the driver roster: add, edit every field, and delete.
 * The names entered here are the ones the API import matches against.
 */
@WebServlet("/admin/drivers")
public class AdminDriversServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String rawEditId = request.getParameter("edit");
        if (rawEditId != null && !rawEditId.isBlank()) {
            try {
                Optional<Driver> driver = services().getDriverService().findById(readId(request, "edit"));
                if (driver.isEmpty()) {
                    showErrorPage(request, response, HttpServletResponse.SC_NOT_FOUND, "This driver does not exist.");
                    return;
                }
                request.setAttribute("editingDriver", driver.get());
            } catch (ValidationException invalidRequest) {
                showErrorPage(request, response, HttpServletResponse.SC_BAD_REQUEST, invalidRequest.getMessage());
                return;
            }
        }
        request.setAttribute("drivers", services().getDriverService().findAll());
        forward(request, response, "admin/drivers.jsp");
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String action = request.getParameter("action");
        try {
            if ("update".equals(action)) {
                services().getDriverService().update(readId(request, "driverId"),
                        request.getParameter("fullName"),
                        request.getParameter("team"),
                        request.getParameter("carNumber"),
                        request.getParameter("imageUrl"));
                flashMessage(request, "The driver was updated.");
            } else if ("delete".equals(action)) {
                services().getDriverService().delete(readId(request, "driverId"));
                flashMessage(request, "The driver and their results were deleted; totals were recalculated.");
            } else {
                services().getDriverService().create(
                        request.getParameter("fullName"),
                        request.getParameter("team"),
                        request.getParameter("carNumber"),
                        request.getParameter("imageUrl"));
                flashMessage(request, "The driver was added.");
            }
        } catch (ValidationException invalidInput) {
            flashError(request, invalidInput.getMessage());
            if ("update".equals(action)) {
                redirect(request, response, "/admin/drivers?edit=" + request.getParameter("driverId"));
                return;
            }
        }
        redirect(request, response, "/admin/drivers");
    }
}
