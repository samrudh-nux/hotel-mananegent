package com.aurelia.hms.controller;

import com.aurelia.hms.model.Booking;
import com.aurelia.hms.model.Payment;
import com.aurelia.hms.model.User;
import com.aurelia.hms.repository.UserRepository;
import com.aurelia.hms.service.BookingService;
import com.aurelia.hms.service.HotelService;
import com.aurelia.hms.service.UserService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.time.LocalDate;

@Controller
public class CustomerBookingController {

    private final BookingService bookingService;
    private final HotelService hotelService;
    private final UserRepository userRepository;
    private final UserService userService;

    public CustomerBookingController(
        BookingService bookingService,
        HotelService hotelService,
        UserRepository userRepository,
        UserService userService
    ) {
        this.bookingService = bookingService;
        this.hotelService = hotelService;
        this.userRepository = userRepository;
        this.userService = userService;
    }

    @GetMapping("/customer/dashboard")
    public String customerDashboard(@AuthenticationPrincipal UserDetails principal, Model model) {
        User user = userRepository.findByEmailIgnoreCase(principal.getUsername()).orElseThrow();
        model.addAttribute("user", user);
        model.addAttribute("hotels", hotelService.listHotels(null, false));
        model.addAttribute("recentBookings", bookingService.getUserBookings(user.getUserId()));
        return "customer-dashboard";
    }

    @PostMapping("/booking/confirm")
    public String confirmBooking(
        @AuthenticationPrincipal UserDetails principal,
        @RequestParam Long roomId,
        @RequestParam String guestName,
        @RequestParam String guestEmail,
        @RequestParam LocalDate checkIn,
        @RequestParam LocalDate checkOut,
        @RequestParam Payment.PaymentMethod paymentMethod,
        RedirectAttributes redirect
    ) {
        try {
            User user = userRepository.findByEmailIgnoreCase(principal.getUsername()).orElseThrow();
            Booking booking = bookingService.createBooking(user, roomId, guestName, guestEmail, checkIn, checkOut, paymentMethod);
            redirect.addFlashAttribute("confirmedBooking", booking);
            return "redirect:/customer/bookings?confirmed=" + booking.getBookingId();
        } catch (Exception ex) {
            redirect.addFlashAttribute("error", ex.getMessage());
            return "redirect:/customer/dashboard";
        }
    }

    @GetMapping("/customer/bookings")
    public String bookingStatusPage(@AuthenticationPrincipal UserDetails principal, Model model) {
        User user = userRepository.findByEmailIgnoreCase(principal.getUsername()).orElseThrow();
        model.addAttribute("bookings", bookingService.getUserBookings(user.getUserId()));
        return "booking-status";
    }

    @PostMapping("/customer/bookings/{bookingId}/cancel")
    public String cancelBooking(
        @AuthenticationPrincipal UserDetails principal,
        @PathVariable String bookingId,
        RedirectAttributes redirect
    ) {
        try {
            User user = userRepository.findByEmailIgnoreCase(principal.getUsername()).orElseThrow();
            bookingService.cancelBooking(bookingId, user);
            redirect.addFlashAttribute("success", "Booking " + bookingId + " cancelled.");
        } catch (Exception ex) {
            redirect.addFlashAttribute("error", ex.getMessage());
        }
        return "redirect:/customer/bookings";
    }

    @GetMapping("/profile")
    public String profilePage(@AuthenticationPrincipal UserDetails principal, Model model) {
        User user = userRepository.findByEmailIgnoreCase(principal.getUsername()).orElseThrow();
        model.addAttribute("user", user);
        return "profile";
    }

    @PostMapping("/profile/update")
    public String updateProfile(
        @AuthenticationPrincipal UserDetails principal,
        @RequestParam String fullName,
        @RequestParam String phone,
        @RequestParam(required = false) String address,
        @RequestParam(required = false) String profilePhoto,
        RedirectAttributes redirect
    ) {
        User user = userRepository.findByEmailIgnoreCase(principal.getUsername()).orElseThrow();
        userService.updateProfile(user, fullName, phone, address, profilePhoto);
        redirect.addFlashAttribute("success", "Profile updated successfully.");
        return "redirect:/profile";
    }
}
