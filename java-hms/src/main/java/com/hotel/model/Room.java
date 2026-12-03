package com.hotel.model;

import java.io.Serializable;
import java.util.Objects;

/**
 * Abstract base class representing a hotel room.
 * Enforces Encapsulation (private fields with validated setters)
 * and Abstraction/Polymorphism (abstract & overridable pricing methods).
 */
public abstract class Room implements Serializable {
    private static final long serialVersionUID = 1L;

    private int roomNumber;
    private double basePricePerNight;
    private int floor;
    private int maxOccupancy;
    private boolean maintenanceMode;

    protected Room(int roomNumber, double basePricePerNight, int floor, int maxOccupancy) {
        setRoomNumber(roomNumber);
        setBasePricePerNight(basePricePerNight);
        setFloor(floor);
        setMaxOccupancy(maxOccupancy);
        this.maintenanceMode = false;
    }

    public int getRoomNumber() {
        return roomNumber;
    }

    public final void setRoomNumber(int roomNumber) {
        if (roomNumber <= 0 || roomNumber > 9999) {
            throw new IllegalArgumentException("Room number must be between 1 and 9999.");
        }
        this.roomNumber = roomNumber;
    }

    public double getBasePricePerNight() {
        return basePricePerNight;
    }

    public final void setBasePricePerNight(double basePricePerNight) {
        if (basePricePerNight <= 0) {
            throw new IllegalArgumentException("Base price per night must be strictly positive.");
        }
        this.basePricePerNight = basePricePerNight;
    }

    public int getFloor() {
        return floor;
    }

    public final void setFloor(int floor) {
        if (floor < 1 || floor > 100) {
            throw new IllegalArgumentException("Floor must be between 1 and 100.");
        }
        this.floor = floor;
    }

    public int getMaxOccupancy() {
        return maxOccupancy;
    }

    public final void setMaxOccupancy(int maxOccupancy) {
        if (maxOccupancy <= 0) {
            throw new IllegalArgumentException("Max occupancy must be at least 1 guest.");
        }
        this.maxOccupancy = maxOccupancy;
    }

    public boolean isMaintenanceMode() {
        return maintenanceMode;
    }

    public void setMaintenanceMode(boolean maintenanceMode) {
        this.maintenanceMode = maintenanceMode;
    }

    /**
     * Shared validation helper for night calculations across all subclasses.
     */
    protected void validateNights(int nights) {
        if (nights <= 0) {
            throw new IllegalArgumentException("Number of nights must be at least 1.");
        }
    }

    /**
     * Polymorphic pricing calculation overridden by each room subclass.
     */
    public abstract double calculatePrice(int nights);

    public abstract String getRoomType();

    public abstract String getAmenitiesSummary();

    @Override
    public String toString() {
        return String.format(
            "Room #%d [%s] | Floor %d | Max %d guests | Base $%.2f/night | %s",
            roomNumber,
            getRoomType(),
            floor,
            maxOccupancy,
            basePricePerNight,
            maintenanceMode ? "Maintenance" : "Operational"
        );
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Room room)) return false;
        return roomNumber == room.roomNumber;
    }

    @Override
    public int hashCode() {
        return Objects.hash(roomNumber);
    }
}
