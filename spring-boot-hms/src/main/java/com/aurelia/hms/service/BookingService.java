package com.aurelia.hms.service;

import com.aurelia.hms.model.*;
import com.aurelia.hms.repository.BookingRepository;
import com.aurelia.hms.repository.PaymentRepository;
import com.aurelia.hms.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;
    private final PaymentRepository paymentRepository;

    public BookingService(
        BookingRepository bookingRepository,
        RoomRepository roomRepository,
        PaymentRepository paymentRepository
    ) {
        this.bookingRepository = bookingRepository;
        this.roomRepository = roomRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional
    public Booking createBooking(
        User user,
        Long roomId,
        String guestName,
        String guestEmail,
        LocalDate checkIn,
        LocalDate checkOut,
        Payment.PaymentMethod paymentMethod
    ) {
        if (checkIn == null || checkOut == null || !checkOut.isAfter(checkIn)) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }

        Room room = roomRepository.findById(roomId)
            .orElseThrow(() -> new IllegalArgumentException("Room not found: " + roomId));

        if (!room.isAvailable()) {
            throw new IllegalStateException("Room #" + room.getRoomNumber() + " is currently unavailable.");
        }

        if (bookingRepository.hasOverlappingBooking(roomId, checkIn, checkOut)) {
            throw new IllegalStateException("Room #" + room.getRoomNumber() + " is already reserved for those dates.");
        }

        Booking booking = new Booking();
        booking.setBookingId("BK-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        booking.setUser(user);
        booking.setHotel(room.getHotel());
        booking.setRoom(room);
        booking.setGuestName(guestName);
        booking.setGuestEmail(guestEmail);
        booking.setCheckInDate(checkIn);
        booking.setCheckOutDate(checkOut);
        booking.setTotalPrice(booking.calculateTotalBill());
        booking.setStatus(Booking.BookingStatus.CONFIRMED);

        Booking saved = bookingRepository.save(booking);

        Payment payment = new Payment();
        payment.setPaymentId("PAY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        payment.setBooking(saved);
        payment.setAmount(saved.getTotalPrice());
        payment.setPaymentMethod(paymentMethod);
        payment.setPaymentStatus(Payment.PaymentStatus.PAID);
        paymentRepository.save(payment);
        saved.setPayment(payment);

        return saved;
    }

    @Transactional
    public void cancelBooking(String bookingId, User currentUser) {
        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingId));

        boolean isPrivileged = currentUser.getRole() == User.Role.ADMIN || currentUser.getRole() == User.Role.STAFF;
        if (!isPrivileged && !booking.getUser().getUserId().equals(currentUser.getUserId())) {
            throw new SecurityException("You are not authorized to cancel this booking.");
        }
        if (booking.getStatus() == Booking.BookingStatus.CHECKED_OUT) {
            throw new IllegalStateException("Cannot cancel a completed stay.");
        }

        booking.setStatus(Booking.BookingStatus.CANCELLED);
        if (booking.getPayment() != null) {
            booking.getPayment().setPaymentStatus(Payment.PaymentStatus.REFUNDED);
        }
        bookingRepository.save(booking);
    }

    public List<Booking> getUserBookings(Long userId) {
        return bookingRepository.findByUserUserIdOrderByCreatedAtDesc(userId);
    }
}
