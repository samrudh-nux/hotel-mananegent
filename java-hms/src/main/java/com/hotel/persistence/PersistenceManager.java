package com.hotel.persistence;

import com.hotel.model.Booking;
import com.hotel.model.Room;
import com.hotel.service.Hotel;

import java.io.BufferedWriter;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.FileWriter;
import java.io.IOException;
import java.io.ObjectInputStream;
import java.io.ObjectOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Handles file-based persistence using Java Object Serialization (.ser)
 * as well as human-readable CSV exports for rooms and bookings.
 */
public class PersistenceManager {
    private final Path dataDirectory;

    public PersistenceManager(String directoryPath) {
        this.dataDirectory = Path.of(directoryPath);
    }

    public void saveHotel(Hotel hotel, String fileName) throws IOException {
        Files.createDirectories(dataDirectory);
        File target = dataDirectory.resolve(fileName).toFile();
        try (ObjectOutputStream oos = new ObjectOutputStream(new FileOutputStream(target))) {
            oos.writeObject(hotel);
        }
        exportCsvSnapshot(hotel);
    }

    public Hotel loadHotel(String fileName) throws IOException, ClassNotFoundException {
        File target = dataDirectory.resolve(fileName).toFile();
        if (!target.exists()) {
            return null;
        }
        try (ObjectInputStream ois = new ObjectInputStream(new FileInputStream(target))) {
            return (Hotel) ois.readObject();
        }
    }

    public void exportCsvSnapshot(Hotel hotel) throws IOException {
        Files.createDirectories(dataDirectory);
        File roomsCsv = dataDirectory.resolve("rooms_snapshot.csv").toFile();
        try (BufferedWriter writer = new BufferedWriter(new FileWriter(roomsCsv))) {
            writer.write("room_number,type,floor,max_occupancy,base_price,amenities\n");
            for (Room room : hotel.getAllRooms()) {
                writer.write(String.format("%d,%s,%d,%d,%.2f,\"%s\"%n",
                    room.getRoomNumber(),
                    room.getRoomType(),
                    room.getFloor(),
                    room.getMaxOccupancy(),
                    room.getBasePricePerNight(),
                    room.getAmenitiesSummary()));
            }
        }

        File bookingsCsv = dataDirectory.resolve("bookings_snapshot.csv").toFile();
        try (BufferedWriter writer = new BufferedWriter(new FileWriter(bookingsCsv))) {
            writer.write("booking_id,reservation_id,guest_name,room_number,check_in,check_out,status,total_bill\n");
            for (Booking booking : hotel.getBookings()) {
                writer.write(String.format("%s,%s,\"%s\",%d,%s,%s,%s,%.2f%n",
                    booking.getBookingId(),
                    booking.getReservation().getReservationId(),
                    booking.getReservation().getGuest().getFullName(),
                    booking.getReservation().getRoom().getRoomNumber(),
                    booking.getReservation().getCheckInDate(),
                    booking.getReservation().getCheckOutDate(),
                    booking.getReservation().getStatus(),
                    booking.calculateTotalBill()));
            }
        }
    }
}
