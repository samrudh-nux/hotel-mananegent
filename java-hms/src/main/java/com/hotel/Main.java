package com.hotel;

import com.hotel.exception.HotelException;
import com.hotel.model.Booking;
import com.hotel.model.DoubleRoom;
import com.hotel.model.Guest;
import com.hotel.model.Room;
import com.hotel.model.SingleRoom;
import com.hotel.model.SuiteRoom;
import com.hotel.persistence.PersistenceManager;
import com.hotel.service.Hotel;

import java.io.IOException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Scanner;

/**
 * Console entry point providing a loop-driven Hotel Management System menu
 * with comprehensive input validation and exception handling.
 */
public class Main {
    private static final String DATA_DIR = "data";
    private static final String STATE_FILE = "hotel_state.ser";

    public static void main(String[] args) {
        PersistenceManager persistence = new PersistenceManager(DATA_DIR);
        Hotel hotel = initializeHotel(persistence);
        Scanner scanner = new Scanner(System.in);

        System.out.println("Welcome to " + hotel.getHotelName() + " Management System");
        boolean running = true;

        while (running) {
            printMenu();
            int choice = readInt(scanner, "Select an option (0-7): ");
            try {
                switch (choice) {
                    case 1 -> handleAddRoom(scanner, hotel);
                    case 2 -> handleViewRooms(hotel);
                    case 3 -> handleBookRoom(scanner, hotel);
                    case 4 -> handleCancelBooking(scanner, hotel);
                    case 5 -> handleCheckOut(scanner, hotel);
                    case 6 -> handleViewReports(hotel);
                    case 7 -> handleSaveState(persistence, hotel);
                    case 0 -> {
                        handleSaveState(persistence, hotel);
                        System.out.println("Session saved. Goodbye!");
                        running = false;
                    }
                    default -> System.out.println("[ERROR] Invalid menu option. Choose between 0 and 7.");
                }
            } catch (HotelException ex) {
                System.out.printf("[HOTEL ERROR - %s] %s%n", ex.getErrorCode(), ex.getMessage());
            } catch (IllegalArgumentException ex) {
                System.out.printf("[VALIDATION ERROR] %s%n", ex.getMessage());
            } catch (Exception ex) {
                System.out.printf("[UNEXPECTED ERROR] %s%n", ex.getMessage());
            }
        }
        scanner.close();
    }

    private static Hotel initializeHotel(PersistenceManager persistence) {
        try {
            Hotel loaded = persistence.loadHotel(STATE_FILE);
            if (loaded != null) {
                System.out.println("Loaded saved hotel data from " + DATA_DIR + "/" + STATE_FILE);
                return loaded;
            }
        } catch (Exception e) {
            System.out.println("Starting fresh hotel inventory (" + e.getMessage() + ")");
        }

        Hotel hotel = new Hotel("Grand Meridian Hotel");
        try {
            hotel.addRoom(new SingleRoom(101, 120.00, 1, true, "Queen"));
            hotel.addRoom(new SingleRoom(102, 110.00, 1, false, "Twin"));
            hotel.addRoom(new DoubleRoom(201, 185.00, 2, false, true));
            hotel.addRoom(new DoubleRoom(202, 175.00, 2, true, false));
            hotel.addRoom(new SuiteRoom(301, 360.00, 3, true, true));
        } catch (HotelException ignored) {
            // Seed rooms have unique numbers
        }
        return hotel;
    }

    private static void printMenu() {
        System.out.println("\n---------------- MAIN MENU ----------------");
        System.out.println("1. Add Room");
        System.out.println("2. View All Rooms");
        System.out.println("3. Book Room");
        System.out.println("4. Cancel Booking");
        System.out.println("5. Check-Out & Generate Bill");
        System.out.println("6. View Reports & Bookings");
        System.out.println("7. Save Data to Disk");
        System.out.println("0. Save & Exit");
        System.out.println("-------------------------------------------");
    }

    private static void handleAddRoom(Scanner scanner, Hotel hotel) throws HotelException {
        System.out.println("Room Types: 1 = Single, 2 = Double, 3 = Suite");
        int type = readInt(scanner, "Choose room type (1-3): ");
        int roomNumber = readInt(scanner, "Enter room number (1-9999): ");
        double price = readDouble(scanner, "Enter base nightly price ($): ");
        int floor = readInt(scanner, "Enter floor number (1-100): ");

        Room room = switch (type) {
            case 1 -> {
                boolean desk = readBoolean(scanner, "Includes work desk? (y/n): ");
                String bed = readNonEmptyString(scanner, "Bed size (Twin/Queen/King): ");
                yield new SingleRoom(roomNumber, price, floor, desk, bed);
            }
            case 2 -> {
                boolean extraBed = readBoolean(scanner, "Extra rollaway bed? (y/n): ");
                boolean balcony = readBoolean(scanner, "Has private balcony? (y/n): ");
                yield new DoubleRoom(roomNumber, price, floor, extraBed, balcony);
            }
            case 3 -> {
                boolean jacuzzi = readBoolean(scanner, "Includes hydro-spa jacuzzi? (y/n): ");
                boolean lounge = readBoolean(scanner, "Executive lounge access? (y/n): ");
                yield new SuiteRoom(roomNumber, price, floor, jacuzzi, lounge);
            }
            default -> throw new IllegalArgumentException("Room type must be 1, 2, or 3.");
        };

        hotel.addRoom(room);
        System.out.println("Added: " + room);
    }

    private static void handleViewRooms(Hotel hotel) {
        System.out.println("\n--- Room Inventory ---");
        if (hotel.getAllRooms().isEmpty()) {
            System.out.println("No rooms registered.");
            return;
        }
        for (Room room : hotel.getAllRooms()) {
            System.out.println(room + " | Amenities: " + room.getAmenitiesSummary());
        }
    }

    private static void handleBookRoom(Scanner scanner, Hotel hotel) throws HotelException {
        LocalDate checkIn = readDate(scanner, "Check-in date (YYYY-MM-DD): ");
        LocalDate checkOut = readDate(scanner, "Check-out date (YYYY-MM-DD): ");

        List<Room> available = hotel.getAvailableRooms(checkIn, checkOut);
        if (available.isEmpty()) {
            System.out.println("No rooms available for the selected date range.");
            return;
        }

        System.out.println("Available rooms for " + checkIn + " to " + checkOut + ":");
        for (Room room : available) {
            System.out.println("  " + room);
        }

        int roomNumber = readInt(scanner, "Enter room number to book: ");
        String guestId = "G-" + System.currentTimeMillis() % 100000;
        String name = readNonEmptyString(scanner, "Guest full name: ");
        String email = readNonEmptyString(scanner, "Guest email: ");
        String phone = readNonEmptyString(scanner, "Guest phone: ");
        String govId = readNonEmptyString(scanner, "Passport / Government ID: ");

        Guest guest = new Guest(guestId, name, email, phone, govId);
        Booking booking = hotel.bookRoom(roomNumber, guest, checkIn, checkOut);
        System.out.println("\nBooking Confirmed!");
        System.out.println(booking.generateFormattedBill());
    }

    private static void handleCancelBooking(Scanner scanner, Hotel hotel) throws HotelException {
        String bookingId = readNonEmptyString(scanner, "Enter Booking ID to cancel (e.g. BK-1001): ");
        hotel.cancelBooking(bookingId);
        System.out.println("Booking " + bookingId + " has been cancelled.");
    }

    private static void handleCheckOut(Scanner scanner, Hotel hotel) throws HotelException {
        String bookingId = readNonEmptyString(scanner, "Enter Booking ID for check-out (e.g. BK-1001): ");
        Map<String, Double> extras = new LinkedHashMap<>();

        while (readBoolean(scanner, "Add an extra charge (Room Service / Spa / Minibar)? (y/n): ")) {
            String desc = readNonEmptyString(scanner, "Charge description: ");
            double amount = readDouble(scanner, "Charge amount ($): ");
            extras.merge(desc, amount, Double::sum);
        }

        String invoice = hotel.checkOutGuest(bookingId, extras);
        System.out.println("\nCheck-Out Complete. Final Invoice:");
        System.out.println(invoice);
    }

    private static void handleViewReports(Hotel hotel) {
        System.out.println();
        System.out.println(hotel.generateSummaryReport());
        System.out.println("\n--- All Bookings ---");
        if (hotel.getBookings().isEmpty()) {
            System.out.println("No bookings recorded yet.");
        } else {
            for (Booking booking : hotel.getBookings()) {
                System.out.println("  " + booking);
            }
        }
    }

    private static void handleSaveState(PersistenceManager persistence, Hotel hotel) {
        try {
            persistence.saveHotel(hotel, STATE_FILE);
            System.out.println("Hotel data saved to " + DATA_DIR + "/" + STATE_FILE + " and CSV snapshots.");
        } catch (IOException e) {
            System.out.println("[FILE ERROR] Could not save hotel state: " + e.getMessage());
        }
    }

    private static int readInt(Scanner scanner, String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = scanner.nextLine().trim();
            try {
                return Integer.parseInt(line);
            } catch (NumberFormatException e) {
                System.out.println("[INPUT ERROR] Please enter a valid integer.");
            }
        }
    }

    private static double readDouble(Scanner scanner, String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = scanner.nextLine().trim();
            try {
                return Double.parseDouble(line);
            } catch (NumberFormatException e) {
                System.out.println("[INPUT ERROR] Please enter a valid decimal number.");
            }
        }
    }

    private static LocalDate readDate(Scanner scanner, String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = scanner.nextLine().trim();
            try {
                return LocalDate.parse(line);
            } catch (DateTimeParseException e) {
                System.out.println("[INPUT ERROR] Invalid date format. Use YYYY-MM-DD (e.g., 2026-12-10).");
            }
        }
    }

    private static String readNonEmptyString(Scanner scanner, String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = scanner.nextLine().trim();
            if (!line.isEmpty()) {
                return line;
            }
            System.out.println("[INPUT ERROR] Value cannot be empty.");
        }
    }

    private static boolean readBoolean(Scanner scanner, String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = scanner.nextLine().trim().toLowerCase();
            if (line.equals("y") || line.equals("yes")) return true;
            if (line.equals("n") || line.equals("no")) return false;
            System.out.println("[INPUT ERROR] Please enter 'y' or 'n'.");
        }
    }
}
