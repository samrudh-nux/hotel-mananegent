package com.hotel.service;

import com.hotel.exception.HotelException;
import com.hotel.model.Booking;
import com.hotel.model.Guest;
import com.hotel.model.Reservation;
import com.hotel.model.Room;

import java.io.Serializable;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Core Hotel aggregate managing Rooms (HashMap), Guests, Reservations, and Bookings (ArrayList).
 */
public class Hotel implements Serializable {
    private static final long serialVersionUID = 1L;

    private String hotelName;
    private final Map<Integer, Room> rooms;
    private final List<Guest> guests;
    private final List<Reservation> reservations;
    private final List<Booking> bookings;
    private int bookingSequence;

    public Hotel(String hotelName) {
        if (hotelName == null || hotelName.trim().isEmpty()) {
            throw new IllegalArgumentException("Hotel name cannot be empty.");
        }
        this.hotelName = hotelName.trim();
        this.rooms = new HashMap<>();
        this.guests = new ArrayList<>();
        this.reservations = new ArrayList<>();
        this.bookings = new ArrayList<>();
        this.bookingSequence = 1001;
    }

    public String getHotelName() {
        return hotelName;
    }

    public void setHotelName(String hotelName) {
        if (hotelName == null || hotelName.trim().isEmpty()) {
            throw new IllegalArgumentException("Hotel name cannot be empty.");
        }
        this.hotelName = hotelName.trim();
    }

    public void addRoom(Room room) throws HotelException {
        if (room == null) {
            throw new IllegalArgumentException("Room cannot be null.");
        }
        if (rooms.containsKey(room.getRoomNumber())) {
            throw new HotelException("DUPLICATE_ROOM",
                "Room #" + room.getRoomNumber() + " already exists in " + hotelName + ".");
        }
        rooms.put(room.getRoomNumber(), room);
    }

    public Room getRoom(int roomNumber) throws HotelException {
        Room room = rooms.get(roomNumber);
        if (room == null) {
            throw new HotelException("ROOM_NOT_FOUND",
                "Room #" + roomNumber + " does not exist.");
        }
        return room;
    }

    public Collection<Room> getAllRooms() {
        List<Room> sorted = new ArrayList<>(rooms.values());
        sorted.sort((a, b) -> Integer.compare(a.getRoomNumber(), b.getRoomNumber()));
        return Collections.unmodifiableList(sorted);
    }

    public List<Guest> getGuests() {
        return Collections.unmodifiableList(guests);
    }

    public List<Reservation> getReservations() {
        return Collections.unmodifiableList(reservations);
    }

    public List<Booking> getBookings() {
        return Collections.unmodifiableList(bookings);
    }

    public boolean isRoomAvailable(int roomNumber, LocalDate checkIn, LocalDate checkOut) throws HotelException {
        Room room = getRoom(roomNumber);
        if (room.isMaintenanceMode()) {
            return false;
        }
        if (checkIn == null || checkOut == null || !checkOut.isAfter(checkIn)) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }
        for (Reservation reservation : reservations) {
            if (reservation.getRoom().getRoomNumber() == roomNumber && reservation.conflictsWith(checkIn, checkOut)) {
                return false;
            }
        }
        return true;
    }

    public List<Room> getAvailableRooms(LocalDate checkIn, LocalDate checkOut) {
        if (checkIn == null || checkOut == null || !checkOut.isAfter(checkIn)) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }
        List<Room> available = new ArrayList<>();
        for (Room room : getAllRooms()) {
            try {
                if (isRoomAvailable(room.getRoomNumber(), checkIn, checkOut)) {
                    available.add(room);
                }
            } catch (HotelException ignored) {
                // Room guaranteed to exist in getAllRooms()
            }
        }
        return available;
    }

    public Booking bookRoom(int roomNumber, Guest guest, LocalDate checkIn, LocalDate checkOut) throws HotelException {
        if (guest == null) {
            throw new IllegalArgumentException("Guest details are required.");
        }
        Room room = getRoom(roomNumber);
        if (room.isMaintenanceMode()) {
            throw new HotelException("ROOM_MAINTENANCE",
                "Room #" + roomNumber + " is currently under maintenance.");
        }
        if (!isRoomAvailable(roomNumber, checkIn, checkOut)) {
            throw new HotelException("DOUBLE_BOOKING",
                String.format("Room #%d is already booked during %s to %s.", roomNumber, checkIn, checkOut));
        }

        if (!guests.contains(guest)) {
            guests.add(guest);
        }

        int seq = bookingSequence++;
        String resId = "RES-" + seq;
        String bookingId = "BK-" + seq;

        Reservation reservation = new Reservation(resId, guest, room, checkIn, checkOut);
        Booking booking = new Booking(bookingId, reservation);

        reservations.add(reservation);
        bookings.add(booking);
        return booking;
    }

    public Booking findBookingById(String bookingId) throws HotelException {
        if (bookingId == null || bookingId.trim().isEmpty()) {
            throw new IllegalArgumentException("Booking ID cannot be empty.");
        }
        for (Booking booking : bookings) {
            if (booking.getBookingId().equalsIgnoreCase(bookingId.trim())) {
                return booking;
            }
        }
        throw new HotelException("BOOKING_NOT_FOUND", "Booking '" + bookingId + "' was not found.");
    }

    public void cancelBooking(String bookingId) throws HotelException {
        Booking booking = findBookingById(bookingId);
        Reservation.Status currentStatus = booking.getReservation().getStatus();
        if (currentStatus == Reservation.Status.CANCELLED) {
            throw new HotelException("ALREADY_CANCELLED", "Booking " + bookingId + " is already cancelled.");
        }
        if (currentStatus == Reservation.Status.CHECKED_OUT) {
            throw new HotelException("ALREADY_CHECKED_OUT", "Cannot cancel booking " + bookingId + " after check-out.");
        }
        booking.cancel();
    }

    public String checkOutGuest(String bookingId, Map<String, Double> extraCharges) throws HotelException {
        Booking booking = findBookingById(bookingId);
        Reservation.Status currentStatus = booking.getReservation().getStatus();
        if (currentStatus == Reservation.Status.CANCELLED) {
            throw new HotelException("CANNOT_CHECKOUT_CANCELLED", "Booking " + bookingId + " was cancelled.");
        }
        if (currentStatus == Reservation.Status.CHECKED_OUT) {
            throw new HotelException("ALREADY_CHECKED_OUT", "Booking " + bookingId + " is already checked out.");
        }
        if (extraCharges != null) {
            for (Map.Entry<String, Double> entry : extraCharges.entrySet()) {
                booking.addExtraCharge(entry.getKey(), entry.getValue());
            }
        }
        booking.markCheckedOut();
        return booking.generateFormattedBill();
    }

    public String generateSummaryReport() {
        int totalRooms = rooms.size();
        int activeReservations = 0;
        int checkedOutCount = 0;
        int cancelledCount = 0;
        double realizedRevenue = 0.0;
        double projectedRevenue = 0.0;

        for (Booking booking : bookings) {
            Reservation.Status status = booking.getReservation().getStatus();
            if (status == Reservation.Status.CONFIRMED) {
                activeReservations++;
                projectedRevenue += booking.calculateTotalBill();
            } else if (status == Reservation.Status.CHECKED_OUT) {
                checkedOutCount++;
                realizedRevenue += booking.calculateTotalBill();
            } else if (status == Reservation.Status.CANCELLED) {
                cancelledCount++;
            }
        }

        StringBuilder sb = new StringBuilder();
        sb.append("================ HOTEL OPERATIONAL REPORT ================\n");
        sb.append(String.format("Property           : %s%n", hotelName));
        sb.append(String.format("Total Rooms        : %d%n", totalRooms));
        sb.append(String.format("Registered Guests  : %d%n", guests.size()));
        sb.append(String.format("Active Bookings    : %d%n", activeReservations));
        sb.append(String.format("Completed Stays    : %d%n", checkedOutCount));
        sb.append(String.format("Cancelled Bookings : %d%n", cancelledCount));
        sb.append(String.format("Realized Revenue   : $%.2f%n", realizedRevenue));
        sb.append(String.format("Projected Revenue  : $%.2f%n", projectedRevenue));
        sb.append("==========================================================");
        return sb.toString();
    }
}
