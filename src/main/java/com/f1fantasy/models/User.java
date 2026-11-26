package com.f1fantasy.models;

import java.io.Serializable;

/**
 * A registered player. The password hash is deliberately absent here: only
 * {@link UserCredential} carries it, so it can never leak into a view or a JSON
 * response by accident.
 */
public final class User implements Serializable {

    private static final long serialVersionUID = 1L;

    private final int userId;
    private final String username;
    private final String email;
    private final int totalPoints;
    private final boolean admin;

    public User(int userId, String username, String email, int totalPoints, boolean admin) {
        this.userId = userId;
        this.username = username;
        this.email = email;
        this.totalPoints = totalPoints;
        this.admin = admin;
    }

    public int getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public String getEmail() {
        return email;
    }

    public int getTotalPoints() {
        return totalPoints;
    }

    public boolean isAdmin() {
        return admin;
    }

    @Override
    public String toString() {
        return "User{userId=" + userId + ", username='" + username + "', totalPoints=" + totalPoints + '}';
    }
}
