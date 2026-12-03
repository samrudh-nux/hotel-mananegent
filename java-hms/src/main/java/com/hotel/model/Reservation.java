package com.hotel.model;

import java.io.Serializable;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Represents a room reservation for a specific date range [checkInDate, checkOutDate).
 * Provides date-overlap validation to prevent double bookings.
 */
public class Reservation implements Serializable {
    private static final long serialVersionUID = 1L;

    public enum Status {
        CONFIRMED,
        CHECKED_OUT,
        CANCELLED
    }

    private String reservationId;
    private Guest guest;
    private Room room;
    private LocalDate checkInDate;
    private LocalDate checkOutDate;
    private Status status;

    public Reservation(String reservationId, Guest guest, Room room, LocalDate checkInDate, LocalDate checkOutDate) {
        setReservationId(reservationId);
        setGuest(guest);
        setRoom(room);
        setDateRange(checkInDate, checkOutDate);
        this.status = Status.CONFIRMED;
    }

    public String getReservationId() {
        return reservationId;
    }

    public final void setReservationId(String reservationId) {
        if (reservationId == null || reservationId.trim().isEmpty()) {
            throw new IllegalArgumentException("Reservation ID cannot be empty.");
        }
        this.reservationId = reservationId.trim();
    }

    public Guest getGuest() {
        return guest;
    }

    public final void setGuest(Guest guest) {
        if (guest == null) {
            throw new IllegalArgumentException("Guest cannot be null.");
        }
        this.guest = guest;
    }

    public Room getRoom() {
        return room;
    }

    public final void setRoom(Room room) {
        if (room == null) {
            throw new IllegalArgumentException("Room cannot be null.");
        }
        this.room = room;
    }

    public LocalDate getCheckInDate() {
        return checkInDate;
    }

    public LocalDate getCheckOutDate() {
        return checkOutDate;
    }

    public final void setDateRange(LocalDate checkInDate, LocalDate checkOutDate) {
        if (checkInDate == null || checkOutDate == null) {
            throw new IllegalArgumentException("Check-in and check-out dates are required.");
        }
        if (!checkOutDate.isAfter(checkInDate)) {
            throw new IllegalArgumentException("Check-out date must be strictly after check-in date.");
        }
        this.checkInDate = checkInDate;
        this.checkOutDate = checkOutDate;
    }

    public Status getStatus() {
        return status;
    }

    public void setStatus(Status status) {
        if (status == null) {
            throw new IllegalArgumentException("Reservation status cannot be null.");
        }
        this.status = status;
    }

    public int getNights() {
        return (int) ChronoUnit.DAYS.between(checkInDate, checkOutDate);
    }

    /**
     * Checks whether this active reservation conflicts with a requested [start, end) range.
     * Cancelled or checked-out reservations do not block future availability.
     */
    public boolean conflictsWith(LocalDate start, LocalDate end) {
        if (status != Status.CONFIRMED) {
            return false;
        }
        return checkInDate.isBefore(end) && start.isBefore(checkOutDate);
    }

    @Override
    public String toString() {
        return String.format(
            "%s | Room #%d (%s) | Guest: %s | %s -> %s (%d nights) | %s",
            reservationId,
            room.getRoomNumber(),
            room.getRoomType(),
            guest.getFullName(),
            checkInDate,
            checkOutDate,
            getNights(),
            status
        );
    }
}
