package com.hotel.model;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Confirmed operational Booking implementing Billable.
 * Delegates polymorphic nightly pricing to Room#calculatePrice(int)
 * and tracks itemized extra charges, taxes, and check-out settlement.
 */
public class Booking implements Billable, Serializable {
    private static final long serialVersionUID = 1L;

    private final String bookingId;
    private final Reservation reservation;
    private final Map<String, Double> extras;
    private final LocalDateTime createdAt;
    private LocalDateTime checkedOutAt;
    private boolean paid;

    public Booking(String bookingId, Reservation reservation) {
        if (bookingId == null || bookingId.trim().isEmpty()) {
            throw new IllegalArgumentException("Booking ID cannot be empty.");
        }
        if (reservation == null) {
            throw new IllegalArgumentException("Reservation cannot be null.");
        }
        this.bookingId = bookingId.trim();
        this.reservation = reservation;
        this.extras = new LinkedHashMap<>();
        this.createdAt = LocalDateTime.now();
        this.paid = false;
    }

    public String getBookingId() {
        return bookingId;
    }

    public Reservation getReservation() {
        return reservation;
    }

    public Map<String, Double> getExtras() {
        return Collections.unmodifiableMap(extras);
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getCheckedOutAt() {
        return checkedOutAt;
    }

    public boolean isPaid() {
        return paid;
    }

    public void addExtraCharge(String description, double amount) {
        if (description == null || description.trim().isEmpty()) {
            throw new IllegalArgumentException("Extra charge description cannot be empty.");
        }
        if (amount <= 0) {
            throw new IllegalArgumentException("Extra charge amount must be positive.");
        }
        extras.merge(description.trim(), amount, Double::sum);
    }

    public void markCheckedOut() {
        this.reservation.setStatus(Reservation.Status.CHECKED_OUT);
        this.checkedOutAt = LocalDateTime.now();
        this.paid = true;
    }

    public void cancel() {
        this.reservation.setStatus(Reservation.Status.CANCELLED);
    }

    @Override
    public double calculateRoomCharges() {
        Room room = reservation.getRoom();
        int nights = reservation.getNights();
        return room.calculatePrice(nights); // Polymorphic dispatch
    }

    @Override
    public double calculateExtrasTotal() {
        double sum = 0.0;
        for (double value : extras.values()) {
            sum += value;
        }
        return Math.round(sum * 100.0) / 100.0;
    }

    @Override
    public double calculateTax() {
        double taxable = calculateRoomCharges() + calculateExtrasTotal();
        return Math.round((taxable * TAX_RATE) * 100.0) / 100.0;
    }

    @Override
    public double calculateTotalBill() {
        double total = calculateRoomCharges() + calculateExtrasTotal() + calculateTax();
        return Math.round(total * 100.0) / 100.0;
    }

    @Override
    public String generateFormattedBill() {
        Room room = reservation.getRoom();
        Guest guest = reservation.getGuest();
        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

        StringBuilder sb = new StringBuilder();
        sb.append("============================================================\n");
        sb.append("                GRAND MERIDIAN HOTEL - INVOICE              \n");
        sb.append("============================================================\n");
        sb.append(String.format("Booking ID    : %-18s Status : %s%n", bookingId, reservation.getStatus()));
        sb.append(String.format("Reservation   : %-18s Issued : %s%n",
            reservation.getReservationId(),
            (checkedOutAt != null ? checkedOutAt : LocalDateTime.now()).format(dtf)));
        sb.append(String.format("Guest         : %s (%s)%n", guest.getFullName(), guest.getEmail()));
        sb.append(String.format("Room          : #%d - %s Room (Floor %d)%n",
            room.getRoomNumber(), room.getRoomType(), room.getFloor()));
        sb.append(String.format("Stay Period   : %s to %s (%d nights)%n",
            reservation.getCheckInDate(), reservation.getCheckOutDate(), reservation.getNights()));
        sb.append("------------------------------------------------------------\n");
        sb.append(String.format("Room Charges (%d nights @ %s rate)   %12s%n",
            reservation.getNights(),
            room.getRoomType(),
            String.format("$%.2f", calculateRoomCharges())));

        if (!extras.isEmpty()) {
            sb.append("Extras & Incidentals:\n");
            for (Map.Entry<String, Double> entry : extras.entrySet()) {
                sb.append(String.format("  - %-38s %12s%n",
                    entry.getKey(), String.format("$%.2f", entry.getValue())));
            }
        } else {
            sb.append(String.format("Extras & Incidentals                       %12s%n", "$0.00"));
        }

        sb.append(String.format("Hospitality Tax (12%% VAT)                  %12s%n",
            String.format("$%.2f", calculateTax())));
        sb.append("------------------------------------------------------------\n");
        sb.append(String.format("TOTAL AMOUNT DUE                           %12s%n",
            String.format("$%.2f", calculateTotalBill())));
        sb.append(String.format("Payment Status: %s%n", paid ? "SETTLED AT CHECK-OUT" : "PENDING SETTLEMENT"));
        sb.append("============================================================");
        return sb.toString();
    }

    @Override
    public String toString() {
        return String.format("%s | %s | Total: $%.2f | %s",
            bookingId,
            reservation.toString(),
            calculateTotalBill(),
            paid ? "Paid" : "Unpaid");
    }
}
