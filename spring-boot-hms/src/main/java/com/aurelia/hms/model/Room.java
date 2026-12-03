package com.aurelia.hms.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.Positive;

@Entity
@Table(name = "rooms")
public class Room {

    public enum RoomType {
        Single, Double, Suite
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "room_id")
    private Long roomId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "hotel_id", nullable = false)
    private Hotel hotel;

    @Column(name = "room_number", nullable = false, length = 20)
    private String roomNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "room_type", nullable = false, length = 20)
    private RoomType roomType;

    @Positive(message = "Price per night must be positive")
    @Column(name = "price_per_night", nullable = false)
    private double pricePerNight;

    @Positive
    @Column(nullable = false)
    private int capacity;

    @Column(nullable = false)
    private boolean available = true;

    @Column(nullable = false, length = 512)
    private String facilities;

    @Column(name = "image_url", length = 512)
    private String imageUrl;

    /**
     * Polymorphic-style room pricing by category:
     * Single: 5% discount for 5+ nights; Suite: 10% executive privilege for 4+ nights.
     */
    public double calculateStayPrice(int nights) {
        if (nights <= 0) {
            throw new IllegalArgumentException("Number of nights must be at least 1.");
        }
        double subtotal = pricePerNight * nights;
        if (roomType == RoomType.Single && nights >= 5) {
            subtotal *= 0.95;
        } else if (roomType == RoomType.Suite && nights >= 4) {
            subtotal *= 0.90;
        }
        return Math.round(subtotal * 100.0) / 100.0;
    }

    public Long getRoomId() { return roomId; }
    public void setRoomId(Long roomId) { this.roomId = roomId; }
    public Hotel getHotel() { return hotel; }
    public void setHotel(Hotel hotel) { this.hotel = hotel; }
    public String getRoomNumber() { return roomNumber; }
    public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }
    public RoomType getRoomType() { return roomType; }
    public void setRoomType(RoomType roomType) { this.roomType = roomType; }
    public double getPricePerNight() { return pricePerNight; }
    public void setPricePerNight(double pricePerNight) {
        if (pricePerNight <= 0) {
            throw new IllegalArgumentException("Nightly price must be strictly positive.");
        }
        this.pricePerNight = pricePerNight;
    }
    public int getCapacity() { return capacity; }
    public void setCapacity(int capacity) { this.capacity = capacity; }
    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }
    public String getFacilities() { return facilities; }
    public void setFacilities(String facilities) { this.facilities = facilities; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
}
