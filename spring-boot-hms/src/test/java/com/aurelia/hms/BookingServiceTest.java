package com.aurelia.hms;

import com.aurelia.hms.model.*;
import com.aurelia.hms.repository.BookingRepository;
import com.aurelia.hms.repository.PaymentRepository;
import com.aurelia.hms.repository.RoomRepository;
import com.aurelia.hms.service.BookingService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private RoomRepository roomRepository;
    @Mock
    private PaymentRepository paymentRepository;

    @InjectMocks
    private BookingService bookingService;

    @Test
    void preventsOverlappingRoomBooking() {
        Hotel hotel = new Hotel();
        hotel.setName("Aurelia Grand Downtown");

        Room room = new Room();
        room.setRoomId(1L);
        room.setHotel(hotel);
        room.setRoomNumber("204");
        room.setRoomType(Room.RoomType.Double);
        room.setPricePerNight(200.0);
        room.setAvailable(true);

        User user = new User();
        user.setUserId(10L);
        user.setFullName("Elena Vance");
        user.setEmail("elena@example.com");
        user.setPhone("555-0192");

        LocalDate in = LocalDate.of(2026, 12, 10);
        LocalDate out = LocalDate.of(2026, 12, 12);

        when(roomRepository.findById(1L)).thenReturn(Optional.of(room));
        when(bookingRepository.hasOverlappingBooking(1L, in, out)).thenReturn(true);

        assertThrows(IllegalStateException.class, () ->
            bookingService.createBooking(user, 1L, "Elena Vance", "elena@example.com", in, out, Payment.PaymentMethod.CREDIT_CARD)
        );
    }

    @Test
    void calculatesTotalBillWithTax() {
        Hotel hotel = new Hotel();
        hotel.setName("Aurelia Grand Downtown");

        Room room = new Room();
        room.setRoomId(2L);
        room.setHotel(hotel);
        room.setRoomNumber("101");
        room.setRoomType(Room.RoomType.Single);
        room.setPricePerNight(100.0);
        room.setAvailable(true);

        User user = new User();
        user.setUserId(10L);

        LocalDate in = LocalDate.of(2026, 12, 10);
        LocalDate out = LocalDate.of(2026, 12, 12);

        when(roomRepository.findById(2L)).thenReturn(Optional.of(room));
        when(bookingRepository.hasOverlappingBooking(2L, in, out)).thenReturn(false);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        Booking created = bookingService.createBooking(user, 2L, "Elena Vance", "elena@example.com", in, out, Payment.PaymentMethod.CREDIT_CARD);
        assertEquals(224.00, created.getTotalPrice(), 0.01); // 2 nights * $100 + 12% VAT
    }
}
