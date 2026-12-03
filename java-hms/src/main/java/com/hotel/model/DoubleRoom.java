package com.hotel.model;

/**
 * Double occupancy room subclass.
 * Overrides calculatePrice(int nights) with an optional extra-bed surcharge per night.
 */
public class DoubleRoom extends Room {
    private static final long serialVersionUID = 1L;
    private static final double EXTRA_BED_FEE_PER_NIGHT = 25.0;

    private boolean extraBedRequested;
    private boolean hasBalcony;

    public DoubleRoom(int roomNumber, double basePricePerNight, int floor, boolean extraBedRequested, boolean hasBalcony) {
        super(roomNumber, basePricePerNight, floor, extraBedRequested ? 3 : 2);
        this.extraBedRequested = extraBedRequested;
        this.hasBalcony = hasBalcony;
    }

    public boolean isExtraBedRequested() {
        return extraBedRequested;
    }

    public void setExtraBedRequested(boolean extraBedRequested) {
        this.extraBedRequested = extraBedRequested;
        setMaxOccupancy(extraBedRequested ? 3 : 2);
    }

    public boolean isHasBalcony() {
        return hasBalcony;
    }

    public void setHasBalcony(boolean hasBalcony) {
        this.hasBalcony = hasBalcony;
    }

    @Override
    public double calculatePrice(int nights) {
        validateNights(nights);
        double nightlyRate = getBasePricePerNight() + (extraBedRequested ? EXTRA_BED_FEE_PER_NIGHT : 0.0);
        return Math.round((nightlyRate * nights) * 100.0) / 100.0;
    }

    @Override
    public String getRoomType() {
        return "Double";
    }

    @Override
    public String getAmenitiesSummary() {
        return "Queen twin/double bedding"
            + (hasBalcony ? ", private balcony" : "")
            + (extraBedRequested ? ", rollaway extra bed (+$25/night)" : "");
    }
}
