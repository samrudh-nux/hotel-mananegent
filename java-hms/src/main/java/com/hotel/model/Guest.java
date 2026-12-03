package com.hotel.model;

import java.io.Serializable;
import java.util.Objects;

/**
 * Represents a hotel guest with strict encapsulation and input validation.
 */
public class Guest implements Serializable {
    private static final long serialVersionUID = 1L;

    private String guestId;
    private String fullName;
    private String email;
    private String phone;
    private String governmentId;

    public Guest(String guestId, String fullName, String email, String phone, String governmentId) {
        setGuestId(guestId);
        setFullName(fullName);
        setEmail(email);
        setPhone(phone);
        setGovernmentId(governmentId);
    }

    public String getGuestId() {
        return guestId;
    }

    public final void setGuestId(String guestId) {
        if (guestId == null || guestId.trim().isEmpty()) {
            throw new IllegalArgumentException("Guest ID cannot be empty.");
        }
        this.guestId = guestId.trim();
    }

    public String getFullName() {
        return fullName;
    }

    public final void setFullName(String fullName) {
        if (fullName == null || fullName.trim().length() < 2) {
            throw new IllegalArgumentException("Guest full name must be at least 2 characters.");
        }
        this.fullName = fullName.trim();
    }

    public String getEmail() {
        return email;
    }

    public final void setEmail(String email) {
        if (email == null || !email.trim().matches("^[\\w.-]+@[\\w.-]+\\.[a-zA-Z]{2,}$")) {
            throw new IllegalArgumentException("Invalid email format.");
        }
        this.email = email.trim();
    }

    public String getPhone() {
        return phone;
    }

    public final void setPhone(String phone) {
        if (phone == null || phone.trim().replaceAll("[^0-9]", "").length() < 7) {
            throw new IllegalArgumentException("Phone number must contain at least 7 digits.");
        }
        this.phone = phone.trim();
    }

    public String getGovernmentId() {
        return governmentId;
    }

    public final void setGovernmentId(String governmentId) {
        if (governmentId == null || governmentId.trim().isEmpty()) {
            throw new IllegalArgumentException("Government ID / Passport number is required.");
        }
        this.governmentId = governmentId.trim();
    }

    @Override
    public String toString() {
        return String.format("%s (%s) | %s | %s", fullName, guestId, email, phone);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Guest guest)) return false;
        return Objects.equals(guestId, guest.guestId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(guestId);
    }
}
