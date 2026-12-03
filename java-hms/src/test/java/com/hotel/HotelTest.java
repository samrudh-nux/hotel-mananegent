package com.hotel;

import com.hotel.exception.HotelException;
import com.hotel.model.Billable;
import com.hotel.model.Booking;
import com.hotel.model.DoubleRoom;
import com.hotel.model.Guest;
import com.hotel.model.Reservation;
import com.hotel.model.Room;
import com.hotel.model.SingleRoom;
import com.hotel.model.SuiteRoom;
import com.hotel.persistence.PersistenceManager;
import com.hotel.service.Hotel;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;
import java.time.LocalDate;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class HotelTest {

    private Hotel hotel;
    private Guest sampleGuest;

    @BeforeEach
    void setUp() throws HotelException {
        hotel = new Hotel("Grand Meridian Hotel");
        hotel.addRoom(new SingleRoom(101, 100.0, 1, true, "Queen"));
        hotel.addRoom(new DoubleRoom(201, 180.0, 2, true, true));
        hotel.addRoom(new SuiteRoom(301, 300.0, 3, true, true));
        sampleGuest = new Guest("G-101", "Elena Vance", "elena@example.com", "+1-555-0192", "P994821");
    }

    @Test
    void encapsulationRejectsInvalidPriceAndEmail() {
        assertThrows(IllegalArgumentException.class,
            () -> new SingleRoom(105, -50.0, 1, true, "Twin"));

        Room single = assertDoesNotThrow(() -> hotel.getRoom(101));
        assertThrows(IllegalArgumentException.class, () -> single.setBasePricePerNight(0));

        assertThrows(IllegalArgumentException.class,
            () -> new Guest("G-102", "Bob", "not-an-email", "555-1234", "ID1"));
    }

    @Test
    void polymorphismCalculatesDistinctRatesPerRoomType() {
        Room single = new SingleRoom(110, 100.0, 1, true, "Queen");
        Room dbl = new DoubleRoom(210, 100.0, 2, true, false);
        Room suite = new SuiteRoom(310, 100.0, 3, true, true);

        // Single: 5+ nights gets 5% discount -> 500 * 0.95 = 475.00
        assertEquals(475.00, single.calculatePrice(5), 0.01);

        // Double with extra bed: (100 + 25) * 3 = 375.00
        assertEquals(375.00, dbl.calculatePrice(3), 0.01);

        // Suite: 3 nights * 1.15 luxury service = 345.00
        assertEquals(345.00, suite.calculatePrice(3), 0.01);
    }

    @Test
    void preventsDoubleBookingForOverlappingDates() throws HotelException {
        LocalDate checkIn = LocalDate.of(2026, 12, 10);
        LocalDate checkOut = LocalDate.of(2026, 12, 14);

        hotel.bookRoom(101, sampleGuest, checkIn, checkOut);

        Guest secondGuest = new Guest("G-202", "Marcus Cole", "marcus@example.com", "+1-555-0144", "P110293");

        // Overlapping range [Dec 12, Dec 15) must throw DOUBLE_BOOKING
        HotelException ex = assertThrows(HotelException.class, () ->
            hotel.bookRoom(101, secondGuest, LocalDate.of(2026, 12, 12), LocalDate.of(2026, 12, 15))
        );
        assertEquals("DOUBLE_BOOKING", ex.getErrorCode());

        // Adjacent non-overlapping range [Dec 14, Dec 16) should succeed
        assertDoesNotThrow(() ->
            hotel.bookRoom(101, secondGuest, LocalDate.of(2026, 12, 14), LocalDate.of(2026, 12, 16))
        );
    }

    @Test
    void cancelBookingReleasesRoomAvailability() throws HotelException {
        LocalDate start = LocalDate.of(2026, 12, 20);
        LocalDate end = LocalDate.of(2026, 12, 23);

        Booking booking = hotel.bookRoom(201, sampleGuest, start, end);
        assertFalse(hotel.isRoomAvailable(201, start, end));

        hotel.cancelBooking(booking.getBookingId());
        assertEquals(Reservation.Status.CANCELLED, booking.getReservation().getStatus());
        assertTrue(hotel.isRoomAvailable(201, start, end));
    }

    @Test
    void checkOutComputesBillWithExtrasAndTax() throws HotelException {
        Booking booking = hotel.bookRoom(101, sampleGuest,
            LocalDate.of(2026, 12, 5), LocalDate.of(2026, 12, 7)); // 2 nights * $100 = $200

        String bill = hotel.checkOutGuest(booking.getBookingId(), Map.of("Room Service", 50.0));

        assertEquals(200.00, booking.calculateRoomCharges(), 0.01);
        assertEquals(50.00, booking.calculateExtrasTotal(), 0.01);
        assertEquals(30.00, booking.calculateTax(), 0.01); // 12% of $250
        assertEquals(280.00, booking.calculateTotalBill(), 0.01);
        assertTrue(booking.isPaid());
        assertTrue(bill.contains("GRAND MERIDIAN HOTEL - INVOICE"));
        assertTrue(bill.contains("$280.00"));
        assertInstanceOf(Billable.class, booking);
    }

    @Test
    void persistenceRoundTripPreservesHotelState(@TempDir Path tempDir) throws Exception {
        hotel.bookRoom(301, sampleGuest, LocalDate.of(2026, 12, 15), LocalDate.of(2026, 12, 17));

        PersistenceManager pm = new PersistenceManager(tempDir.toString());
        pm.saveHotel(hotel, "state.ser");

        Hotel restored = pm.loadHotel("state.ser");
        assertNotNull(restored);
        assertEquals(3, restored.getAllRooms().size());
        assertEquals(1, restored.getBookings().size());
        assertEquals("BK-1001", restored.getBookings().get(0).getBookingId());
    }
}
