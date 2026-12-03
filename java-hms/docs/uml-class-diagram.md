# UML Class Diagram — Hotel Management System

```mermaid
classDiagram
    class Billable {
        <<interface>>
        +double TAX_RATE = 0.12
        +calculateRoomCharges() double
        +calculateExtrasTotal() double
        +calculateTax() double
        +calculateTotalBill() double
        +generateFormattedBill() String
    }

    class Room {
        <<abstract>>
        -int roomNumber
        -double basePricePerNight
        -int floor
        -int maxOccupancy
        -boolean maintenanceMode
        +getRoomNumber() int
        +setRoomNumber(int) void
        +getBasePricePerNight() double
        +setBasePricePerNight(double) void
        #validateNights(int) void
        +calculatePrice(int nights)* double
        +getRoomType()* String
        +getAmenitiesSummary()* String
    }

    class SingleRoom {
        -boolean hasWorkDesk
        -String bedSize
        +calculatePrice(int nights) double
        +getRoomType() String
        +getAmenitiesSummary() String
    }

    class DoubleRoom {
        -boolean extraBedRequested
        -boolean hasBalcony
        +calculatePrice(int nights) double
        +getRoomType() String
        +getAmenitiesSummary() String
    }

    class SuiteRoom {
        -boolean hasJacuzzi
        -boolean loungeAccess
        +calculatePrice(int nights) double
        +getRoomType() String
        +getAmenitiesSummary() String
    }

    class Guest {
        -String guestId
        -String fullName
        -String email
        -String phone
        -String governmentId
        +setEmail(String) void
        +setPhone(String) void
    }

    class Reservation {
        -String reservationId
        -Guest guest
        -Room room
        -LocalDate checkInDate
        -LocalDate checkOutDate
        -Status status
        +getNights() int
        +conflictsWith(LocalDate, LocalDate) boolean
    }

    class Booking {
        -String bookingId
        -Reservation reservation
        -Map~String, Double~ extras
        -boolean paid
        +addExtraCharge(String, double) void
        +markCheckedOut() void
        +cancel() void
        +calculateRoomCharges() double
        +calculateTax() double
        +calculateTotalBill() double
        +generateFormattedBill() String
    }

    class Hotel {
        -String hotelName
        -Map~Integer, Room~ rooms
        -List~Guest~ guests
        -List~Reservation~ reservations
        -List~Booking~ bookings
        +addRoom(Room) void
        +isRoomAvailable(int, LocalDate, LocalDate) boolean
        +bookRoom(int, Guest, LocalDate, LocalDate) Booking
        +cancelBooking(String) void
        +checkOutGuest(String, Map) String
        +generateSummaryReport() String
    }

    class PersistenceManager {
        -Path dataDirectory
        +saveHotel(Hotel, String) void
        +loadHotel(String) Hotel
        +exportCsvSnapshot(Hotel) void
    }

    class Main {
        +main(String[] args)$ void
    }

    Room <|-- SingleRoom
    Room <|-- DoubleRoom
    Room <|-- SuiteRoom
    Billable <|.. Booking
    Reservation --> Guest : associates
    Reservation --> Room : reserves
    Booking *-- Reservation : wraps
    Hotel o-- Room : manages
    Hotel *-- Booking : tracks
    Hotel *-- Reservation : stores
    Main ..> Hotel : controls
    Main ..> PersistenceManager : persists via
```
