package com.hotel.model;

/**
 * Contract for any entity capable of generating an itemized financial bill.
 * Demonstrates OOP Abstraction via interfaces.
 */
public interface Billable {
    double TAX_RATE = 0.12; // 12% hospitality VAT/service tax

    double calculateRoomCharges();

    double calculateExtrasTotal();

    double calculateTax();

    double calculateTotalBill();

    String generateFormattedBill();
}
