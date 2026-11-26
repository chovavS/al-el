package com.f1fantasy.models;

/**
 * Login-only projection of a user: the id, the name and the stored hash.
 * Kept separate from {@link User} so the hash never reaches the web layer.
 */
public final class UserCredential {

    private final int userId;
    private final String username;
    private final String passwordHash;
    private final boolean admin;

    public UserCredential(int userId, String username, String passwordHash, boolean admin) {
        this.userId = userId;
        this.username = username;
        this.passwordHash = passwordHash;
        this.admin = admin;
    }

    public int getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public boolean isAdmin() {
        return admin;
    }
}
