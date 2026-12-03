package com.hotel.persistence;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.SQLException;

/**
 * Optional JDBC persistence bridge for MySQL integration.
 * Configure DB_URL, DB_USER, and DB_PASSWORD environment variables when switching
 * from file-based persistence to relational SQL storage.
 */
public class DatabaseManager {
    private final String url;
    private final String username;
    private final String password;

    public DatabaseManager(String url, String username, String password) {
        this.url = url;
        this.username = username;
        this.password = password;
    }

    public Connection getConnection() throws SQLException {
        return DriverManager.getConnection(url, username, password);
    }

    public void initializeSchema() throws SQLException {
        String createRooms = """
            CREATE TABLE IF NOT EXISTS rooms (
                room_number INT PRIMARY KEY,
                room_type VARCHAR(20) NOT NULL,
                floor INT NOT NULL,
                max_occupancy INT NOT NULL,
                base_price DECIMAL(10, 2) NOT NULL
            )
            """;

        String createBookings = """
            CREATE TABLE IF NOT EXISTS bookings (
                booking_id VARCHAR(32) PRIMARY KEY,
                room_number INT NOT NULL,
                guest_name VARCHAR(120) NOT NULL,
                check_in DATE NOT NULL,
                check_out DATE NOT NULL,
                status VARCHAR(20) NOT NULL,
                total_bill DECIMAL(10, 2) NOT NULL,
                FOREIGN KEY (room_number) REFERENCES rooms(room_number)
            )
            """;

        try (Connection conn = getConnection();
             PreparedStatement psRooms = conn.prepareStatement(createRooms);
             PreparedStatement psBookings = conn.prepareStatement(createBookings)) {
            psRooms.execute();
            psBookings.execute();
        }
    }
}
