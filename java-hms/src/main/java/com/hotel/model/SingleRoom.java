package com.hotel.model;

/**
 * Single occupancy room subclass.
 * Overrides calculatePrice(int nights) with a 5% extended-stay discount for 5+ nights.
 */
public class SingleRoom extends Room {
    private static final long serialVersionUID = 1L;

    private boolean hasWorkDesk;
    private String bedSize;

    public SingleRoom(int roomNumber, double basePricePerNight, int floor, boolean hasWorkDesk, String bedSize) {
        super(roomNumber, basePricePerNight, floor, 1);
        setHasWorkDesk(hasWorkDesk);
        setBedSize(bedSize);
    }

    public boolean isHasWorkDesk() {
        return hasWorkDesk;
    }

    public final void setHasWorkDesk(boolean hasWorkDesk) {
        this.hasWorkDesk = hasWorkDesk;
    }

    public String getBedSize() {
        return bedSize;
    }

    public final void setBedSize(String bedSize) {
        if (bedSize == null || bedSize.trim().isEmpty()) {
            throw new IllegalArgumentException("Bed size cannot be empty.");
        }
        this.bedSize = bedSize.trim();
    }

    @Override
    public double calculatePrice(int nights) {
        validateNights(nights);
        double subtotal = getBasePricePerNight() * nights;
        if (nights >= 5) {
            subtotal *= 0.95; // 5% extended-stay discount
        }
        return Math.round(subtotal * 100.0) / 100.0;
    }

    @Override
    public String getRoomType() {
        return "Single";
    }

    @Override
    public String getAmenitiesSummary() {
        return bedSize + " bed" + (hasWorkDesk ? ", ergonomic work desk, high-speed Wi-Fi" : ", high-speed Wi-Fi");
    }
}
