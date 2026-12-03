package com.aurelia.hms.model;

/**
 * Billing contract implemented by Booking and Payment summaries.
 * Demonstrates OOP Abstraction via interfaces.
 */
public interface Billable {
    double TAX_RATE = 0.12;

    double calculateSubtotal();

    double calculateTax();

    double calculateTotalBill();
}
