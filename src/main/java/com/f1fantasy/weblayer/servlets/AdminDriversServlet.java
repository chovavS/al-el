package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.exceptions.ValidationException;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/**
 * Admin screen for the driver roster. The names entered here are the ones the
 * API import matches against, so they must match the official driver names.
 */
@WebServlet("/admin/drivers")
public class AdminDriversServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setAttribute("drivers", services().getDriverService().findAll());
        forward(request, response, "admin/drivers.jsp");
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        try {
            services().getDriverService().create(
                    request.getParameter("fullName"),
                    request.getParameter("team"),
                    request.getParameter("carNumber"),
                    request.getParameter("imageUrl"));
            flashMessage(request, "The driver was added.");
        } catch (ValidationException invalidInput) {
            flashError(request, invalidInput.getMessage());
        }
        redirect(request, response, "/admin/drivers");
    }
}
