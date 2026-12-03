package com.aurelia.hms.controller;

import com.aurelia.hms.model.Hotel;
import com.aurelia.hms.model.Room;
import com.aurelia.hms.service.HotelService;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/hotels")
public class HotelApiController {

    private final HotelService hotelService;

    public HotelApiController(HotelService hotelService) {
        this.hotelService = hotelService;
    }

    @GetMapping
    public Map<String, Object> listHotels(
        @RequestParam(required = false) String query,
        @RequestParam(defaultValue = "false") boolean liveOnly
    ) {
        List<Hotel> hotels = hotelService.listHotels(query, liveOnly);
        return Map.of(
            "catalogMode", hotelService.getActiveCatalogMode(),
            "count", hotels.size(),
            "hotels", hotels
        );
    }

    @GetMapping("/{hotelId}/availability")
    public List<Room> checkAvailability(
        @PathVariable Long hotelId,
        @RequestParam(required = false) Room.RoomType roomType,
        @RequestParam(required = false) Double maxPrice,
        @RequestParam LocalDate checkIn,
        @RequestParam LocalDate checkOut
    ) {
        return hotelService.findAvailableRooms(hotelId, roomType, maxPrice, checkIn, checkOut);
    }
}
