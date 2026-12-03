package com.aurelia.hms.repository;

import com.aurelia.hms.model.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, String> {

    List<Booking> findByUserUserIdOrderByCreatedAtDesc(Long userId);

    List<Booking> findAllByOrderByCreatedAtDesc();

    @Query("""
        SELECT COUNT(b) > 0 FROM Booking b
        WHERE b.room.roomId = :roomId
          AND b.status = com.aurelia.hms.model.Booking$BookingStatus.CONFIRMED
          AND b.checkInDate < :checkOut
          AND b.checkOutDate > :checkIn
    """)
    boolean hasOverlappingBooking(
        @Param("roomId") Long roomId,
        @Param("checkIn") LocalDate checkIn,
        @Param("checkOut") LocalDate checkOut
    );
}
