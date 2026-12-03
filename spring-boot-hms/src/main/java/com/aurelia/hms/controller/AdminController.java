package com.aurelia.hms.controller;

import com.aurelia.hms.model.Booking;
import com.aurelia.hms.model.Room;
import com.aurelia.hms.repository.BookingRepository;
import com.aurelia.hms.repository.HotelRepository;
import com.aurelia.hms.repository.RoomRepository;
import com.aurelia.hms.repository.UserRepository;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.util.List;

@Controller
@RequestMapping("/admin")
public class AdminController {

    private final HotelRepository hotelRepository;
    private final RoomRepository roomRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;

    public AdminController(
        HotelRepository hotelRepository,
        RoomRepository roomRepository,
        BookingRepository bookingRepository,
        UserRepository userRepository
    ) {
        this.hotelRepository = hotelRepository;
        this.roomRepository = roomRepository;
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/dashboard")
    public String adminDashboard(Model model) {
        List<Booking> bookings = bookingRepository.findAllByOrderByCreatedAtDesc();
        List<Room> rooms = roomRepository.findAll();

        double totalRevenue = bookings.stream()
            .filter(b -> b.getStatus() != Booking.BookingStatus.CANCELLED)
            .mapToDouble(Booking::getTotalPrice)
            .sum();

        long occupiedRooms = bookings.stream()
            .filter(b -> b.getStatus() == Booking.BookingStatus.CONFIRMED)
            .map(b -> b.getRoom().getRoomId())
            .distinct()
            .count();

        model.addAttribute("totalBookings", bookings.size());
        model.addAttribute("totalRevenue", totalRevenue);
        model.addAttribute("occupiedRooms", occupiedRooms);
        model.addAttribute("availableRooms", Math.max(0, rooms.size() - occupiedRooms));
        model.addAttribute("hotels", hotelRepository.findAll());
        model.addAttribute("rooms", rooms);
        model.addAttribute("bookings", bookings);
        model.addAttribute("customers", userRepository.findAll());
        return "admin-dashboard";
    }

    @PostMapping("/rooms/{roomId}/price")
    public String updateRoomPrice(
        @PathVariable Long roomId,
        @RequestParam double pricePerNight,
        @RequestParam(defaultValue = "true") boolean available,
        RedirectAttributes redirect
    ) {
        Room room = roomRepository.findById(roomId).orElseThrow();
        room.setPricePerNight(pricePerNight);
        room.setAvailable(available);
        roomRepository.save(room);
        redirect.addFlashAttribute("success", "Updated Room #" + room.getRoomNumber());
        return "redirect:/admin/dashboard";
    }
}
