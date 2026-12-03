package com.aurelia.hms.repository;

import com.aurelia.hms.model.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface RoomRepository extends JpaRepository<Room, Long> {

    List<Room> findByHotelHotelId(Long hotelId);

    @Query("""
        SELECT r FROM Room r
        WHERE r.hotel.hotelId = :hotelId
          AND r.available = TRUE
          AND (:roomType IS NULL OR r.roomType = :roomType)
          AND (:maxPrice IS NULL OR r.pricePerNight <= :maxPrice)
          AND r.roomId NOT IN (
              SELECT b.room.roomId FROM Booking b
              WHERE b.status = com.aurelia.hms.model.Booking$BookingStatus.CONFIRMED
                AND b.checkInDate < :checkOut
                AND b.checkOutDate > :checkIn
          )
    """)
    List<Room> findAvailableRooms(
        @Param("hotelId") Long hotelId,
        @Param("roomType") Room.RoomType roomType,
        @Param("maxPrice") Double maxPrice,
        @Param("checkIn") LocalDate checkIn,
        @Param("checkOut") LocalDate checkOut
    );
}
