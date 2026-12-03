package com.hotel.model;

/**
 * Luxury suite room subclass.
 * Overrides calculatePrice(int nights) with a 15% luxury concierge & lounge service multiplier.
 */
public class SuiteRoom extends Room {
    private static final long serialVersionUID = 1L;
    private static final double LUXURY_SERVICE_MULTIPLIER = 1.15;

    private boolean hasJacuzzi;
    private boolean loungeAccess;

    public SuiteRoom(int roomNumber, double basePricePerNight, int floor, boolean hasJacuzzi, boolean loungeAccess) {
        super(roomNumber, basePricePerNight, floor, 4);
        this.hasJacuzzi = hasJacuzzi;
        this.loungeAccess = loungeAccess;
    }

    public boolean isHasJacuzzi() {
        return hasJacuzzi;
    }

    public void setHasJacuzzi(boolean hasJacuzzi) {
        this.hasJacuzzi = hasJacuzzi;
    }

    public boolean isLoungeAccess() {
        return loungeAccess;
    }

    public void setLoungeAccess(boolean loungeAccess) {
        this.loungeAccess = loungeAccess;
    }

    @Override
    public double calculatePrice(int nights) {
        validateNights(nights);
        double raw = getBasePricePerNight() * nights * LUXURY_SERVICE_MULTIPLIER;
        if (nights >= 4) {
            raw *= 0.90; // 10% executive suite multi-night privilege
        }
        return Math.round(raw * 100.0) / 100.0;
    }

    @Override
    public String getRoomType() {
        return "Suite";
    }

    @Override
    public String getAmenitiesSummary() {
        return "King master suite, panoramic parlor"
            + (hasJacuzzi ? ", hydro-spa jacuzzi" : "")
            + (loungeAccess ? ", executive club lounge access" : "");
    }
}
