package com.f1fantasy.weblayer.applicationcontext;

import jakarta.servlet.ServletContext;
import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.servlet.annotation.WebListener;

/**
 * Builds the {@link ApplicationContext} once, when the web application starts,
 * and publishes it in application scope.
 * <p>
 * Startup failures are logged loudly: a misconfigured database should be
 * obvious in the server log, not appear later as a random 500 page.
 */
@WebListener
public class ApplicationStartupListener implements ServletContextListener {

    @Override
    public void contextInitialized(ServletContextEvent event) {
        ServletContext servletContext = event.getServletContext();
        try {
            ApplicationContext applicationContext = ApplicationContextFactory.create();
            servletContext.setAttribute(ApplicationContext.SERVLET_CONTEXT_ATTRIBUTE, applicationContext);
            servletContext.log("F1 Fantasy started: services and database configuration loaded.");
        } catch (RuntimeException configurationFailure) {
            servletContext.log("F1 Fantasy could not start: " + configurationFailure.getMessage(), configurationFailure);
            throw configurationFailure;
        }
    }

    @Override
    public void contextDestroyed(ServletContextEvent event) {
        event.getServletContext().removeAttribute(ApplicationContext.SERVLET_CONTEXT_ATTRIBUTE);
        event.getServletContext().log("F1 Fantasy stopped.");
    }
}
