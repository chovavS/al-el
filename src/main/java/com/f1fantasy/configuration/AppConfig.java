package com.f1fantasy.configuration;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

/**
 * Typed, read-only view over {@code app.properties}.
 * <p>
 * Single responsibility: turning a properties file into validated, typed settings.
 * No other class reads the raw file, so a missing key fails fast at startup
 * instead of producing a NullPointerException deep inside a servlet.
 */
public final class AppConfig {

    private static final String RESOURCE_NAME = "/app.properties";

    private final Properties properties;

    private AppConfig(Properties properties) {
        this.properties = properties;
    }

    public static AppConfig load() {
        Properties properties = new Properties();
        try (InputStream stream = AppConfig.class.getResourceAsStream(RESOURCE_NAME)) {
            if (stream == null) {
                throw new IllegalStateException("Configuration file not found on classpath: " + RESOURCE_NAME);
            }
            properties.load(stream);
        } catch (IOException cause) {
            throw new IllegalStateException("Unable to read " + RESOURCE_NAME, cause);
        }
        return new AppConfig(properties);
    }

    public String databaseUrl() {
        return require("db.url");
    }

    public String databaseUser() {
        return require("db.username");
    }

    public String databasePassword() {
        return properties.getProperty("db.password", "");
    }

    public String databaseDriver() {
        return properties.getProperty("db.driver", "com.mysql.cj.jdbc.Driver");
    }

    public String f1ApiBaseUrl() {
        return require("f1.api.base-url");
    }

    public int f1ApiTimeoutSeconds() {
        return intOrDefault("f1.api.timeout-seconds", 10);
    }

    public int leaderboardSize() {
        return intOrDefault("leaderboard.size", 10);
    }

    private String require(String key) {
        String value = properties.getProperty(key);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Missing required configuration key: " + key);
        }
        return value.trim();
    }

    private int intOrDefault(String key, int fallback) {
        String value = properties.getProperty(key);
        if (value == null || value.isBlank()) {
            return fallback;
        }
        try {
            return Integer.parseInt(value.trim());
        } catch (NumberFormatException cause) {
            throw new IllegalStateException("Configuration key " + key + " must be a whole number, was: " + value, cause);
        }
    }
}
