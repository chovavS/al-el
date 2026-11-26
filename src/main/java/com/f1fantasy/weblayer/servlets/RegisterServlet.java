package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.datatransferobjects.SessionUser;
import com.f1fantasy.exceptions.ValidationException;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/**
 * Creates a new player account and signs the player straight in.
 */
@WebServlet("/register")
public class RegisterServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (currentUser(request) != null) {
            redirect(request, response, "/dashboard");
            return;
        }
        forward(request, response, "register.jsp");
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String username = request.getParameter("username");
        String email = request.getParameter("email");
        try {
            ensurePasswordsMatch(request.getParameter("password"), request.getParameter("confirmPassword"));
            SessionUser user = services().getAuthService().register(username, email, request.getParameter("password"));
            signIn(request, user);
            flashMessage(request, "Your account is ready. Good luck, " + user.getUsername() + "!");
            redirect(request, response, "/dashboard");
        } catch (ValidationException failure) {
            request.setAttribute("registerError", failure.getMessage());
            request.setAttribute("typedUsername", username);
            request.setAttribute("typedEmail", email);
            forward(request, response, "register.jsp");
        }
    }

    private void ensurePasswordsMatch(String password, String confirmation) throws ValidationException {
        if (password == null || !password.equals(confirmation)) {
            throw new ValidationException("confirmPassword", "The two passwords do not match.");
        }
    }
}
