package com.f1fantasy.weblayer.servlets;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/**
 * Entry point of the application: signed-in players go to their dashboard,
 * visitors go to the login form.
 */
@WebServlet(urlPatterns = {"", "/home"})
public class HomeServlet extends BaseServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (currentUser(request) != null) {
            redirect(request, response, "/dashboard");
        } else {
            redirect(request, response, "/login");
        }
    }
}
