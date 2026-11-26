package com.f1fantasy.weblayer.servlets;

import com.f1fantasy.datatransferobjects.SessionUser;
import com.f1fantasy.exceptions.AuthenticationException;
import com.f1fantasy.exceptions.ValidationException;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/**
 * Shows the login form and authenticates the credentials it submits.
 * <p>
 * A failed attempt always produces the same message, and the typed username is
 * kept so the visitor does not have to re-enter everything.
 */
@WebServlet("/login")
public class LoginServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (currentUser(request) != null) {
            redirect(request, response, "/dashboard");
            return;
        }
        forward(request, response, "login.jsp");
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String username = request.getParameter("username");
        try {
            SessionUser user = services().getAuthService()
                    .login(username, request.getParameter("password"));
            signIn(request, user);
            flashMessage(request, "Welcome back, " + user.getUsername() + "!");
            redirect(request, response, "/dashboard");
        } catch (AuthenticationException | ValidationException failure) {
            request.setAttribute("loginError", failure.getMessage());
            request.setAttribute("typedUsername", username);
            forward(request, response, "login.jsp");
        }
    }
}
