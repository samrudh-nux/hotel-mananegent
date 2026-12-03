package com.hotel.exception;

/**
 * Custom checked exception for domain-specific hotel management errors
 * such as double bookings, invalid room numbers, or invalid state transitions.
 */
public class HotelException extends Exception {

    private final String errorCode;

    public HotelException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }
}
