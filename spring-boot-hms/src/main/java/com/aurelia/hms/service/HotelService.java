package com.aurelia.hms.service;

import com.aurelia.hms.model.Hotel;
import com.aurelia.hms.model.Room;
import com.aurelia.hms.repository.HotelRepository;
import com.aurelia.hms.repository.RoomRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

/**
 * Hotel catalog service cleanly separating seeded demo hotels from external live API feeds.
 */
@Service
public class HotelService {

    private final HotelRepository hotelRepository;
    private final RoomRepository roomRepository;

    @Value("${hotel.catalog.mode:DEMO_CATALOG}")
    private String catalogMode;

    public HotelService(HotelRepository hotelRepository, RoomRepository roomRepository) {
        this.hotelRepository = hotelRepository;
        this.roomRepository = roomRepository;
    }

    public List<Hotel> listHotels(String cityQuery, boolean liveFeedOnly) {
        Hotel.DataSource filterSource = liveFeedOnly ? Hotel.DataSource.EXTERNAL_FEED : null;
        return hotelRepository.searchHotels(
            cityQuery == null || cityQuery.isBlank() ? null : cityQuery.trim(),
            filterSource
        );
    }

    public Hotel getHotelOrThrow(Long hotelId) {
        return hotelRepository.findById(hotelId)
            .orElseThrow(() -> new IllegalArgumentException("Hotel not found with ID: " + hotelId));
    }

    public List<Room> findAvailableRooms(Long hotelId, Room.RoomType type, Double maxPrice, LocalDate checkIn, LocalDate checkOut) {
        if (checkIn == null || checkOut == null || !checkOut.isAfter(checkIn)) {
            throw new IllegalArgumentException("Check-out date must be strictly after check-in date.");
        }
        return roomRepository.findAvailableRooms(hotelId, type, maxPrice, checkIn, checkOut);
    }

    public String getActiveCatalogMode() {
        return catalogMode;
    }
}
