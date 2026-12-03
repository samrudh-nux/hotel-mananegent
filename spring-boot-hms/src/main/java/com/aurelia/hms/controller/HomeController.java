package com.aurelia.hms.controller;

import com.aurelia.hms.model.Hotel;
import com.aurelia.hms.model.Room;
import com.aurelia.hms.repository.ReviewRepository;
import com.aurelia.hms.service.HotelService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.time.LocalDate;
import java.util.List;

@Controller
public class HomeController {

    private final HotelService hotelService;
    private final ReviewRepository reviewRepository;

    @Value("${google.maps.api.key:}")
    private String googleMapsApiKey;

    public HomeController(HotelService hotelService, ReviewRepository reviewRepository) {
        this.hotelService = hotelService;
        this.reviewRepository = reviewRepository;
    }

    @GetMapping("/")
    public String home(
        @RequestParam(required = false) String query,
        @RequestParam(defaultValue = "false") boolean liveOnly,
        Model model
    ) {
        List<Hotel> hotels = hotelService.listHotels(query, liveOnly);
        model.addAttribute("hotels", hotels);
        model.addAttribute("catalogMode", hotelService.getActiveCatalogMode());
        model.addAttribute("query", query);
        return "index";
    }

    @GetMapping("/hotels/{id}")
    public String hotelDetails(
        @PathVariable Long id,
        @RequestParam(required = false) Room.RoomType roomType,
        @RequestParam(required = false) Double maxPrice,
        @RequestParam(required = false) LocalDate checkIn,
        @RequestParam(required = false) LocalDate checkOut,
        Model model
    ) {
        Hotel hotel = hotelService.getHotelOrThrow(id);
        LocalDate start = checkIn != null ? checkIn : LocalDate.now().plusDays(1);
        LocalDate end = checkOut != null ? checkOut : start.plusDays(2);

        List<Room> availableRooms = hotelService.findAvailableRooms(id, roomType, maxPrice, start, end);
        model.addAttribute("hotel", hotel);
        model.addAttribute("rooms", availableRooms);
        model.addAttribute("reviews", reviewRepository.findByHotelHotelIdOrderByCreatedAtDesc(id));
        model.addAttribute("checkIn", start);
        model.addAttribute("checkOut", end);
        return "hotel-details";
    }

    @GetMapping("/location/{hotelId}")
    public String hotelLocation(@PathVariable Long hotelId, Model model) {
        Hotel hotel = hotelService.getHotelOrThrow(hotelId);
        model.addAttribute("hotel", hotel);
        model.addAttribute("googleMapsApiKey", googleMapsApiKey);
        return "location-map";
    }
}
