package com.f1fantasy.datatransferobjects;

import java.io.Serializable;

/**
 * The small object stored in the {@code HttpSession} after a successful login.
 * <p>
 * Only the three fields the UI needs - never the password hash, the e-mail or
 * the whole {@code User} entity.
 */
public final class SessionUser implements Serializable {

    private static final long serialVersionUID = 1L;

    private final int userId;
    private final String username;
    private final boolean admin;

    public SessionUser(int userId, String username, boolean admin) {
        this.userId = userId;
        this.username = username;
        this.admin = admin;
    }

    public int getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public boolean isAdmin() {
        return admin;
    }
}
