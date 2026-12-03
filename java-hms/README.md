# Grand Meridian — Console Hotel Management System (Java OOP)

A complete console-based Hotel Management System written in Java 17 demonstrating core Object-Oriented Programming principles: **Encapsulation**, **Inheritance**, **Polymorphism**, and **Abstraction**, backed by file persistence, JUnit 5 unit tests, and an optional JDBC MySQL schema bridge.

## Project Structure

```text
java-hms/
├── pom.xml
├── README.md
├── docs/
│   └── uml-class-diagram.md
└── src/
    ├── main/java/com/hotel/
    │   ├── Main.java
    │   ├── exception/HotelException.java
    │   ├── model/
    │   │   ├── Billable.java
    │   │   ├── Room.java
    │   │   ├── SingleRoom.java
    │   │   ├── DoubleRoom.java
    │   │   ├── SuiteRoom.java
    │   │   ├── Guest.java
    │   │   ├── Reservation.java
    │   │   └── Booking.java
    │   ├── service/Hotel.java
    │   └── persistence/
    │       ├── PersistenceManager.java
    │       └── DatabaseManager.java
    └── test/java/com/hotel/HotelTest.java
```

## OOP Architecture Highlights

- **Abstraction**: `Billable` defines the financial billing contract (`calculateRoomCharges`, `calculateTax`, `calculateTotalBill`, `generateFormattedBill`), while abstract `Room` defines shared room state and enforces subclass implementation of `calculatePrice(int nights)`, `getRoomType()`, and `getAmenitiesSummary()`.
- **Encapsulation**: All domain fields are `private` with validation inside setters (positive nightly rates, valid floor bounds, email regex, phone digit length, check-out after check-in).
- **Inheritance & Polymorphism**: `SingleRoom` (5% discount on 5+ nights), `DoubleRoom` (+$25/night rollaway bed option), and `SuiteRoom` (1.15x luxury service multiplier with 10% discount on 4+ nights) extend `Room` and override `calculatePrice(int nights)`.
- **Exception Handling**: `Main` uses `try-catch` loops around `Scanner` input parsing and catches `HotelException` (`DOUBLE_BOOKING`, `ROOM_NOT_FOUND`, `DUPLICATE_ROOM`) and `IllegalArgumentException` gracefully.
- **Persistence**: `PersistenceManager` serializes the full `Hotel` object graph to `data/hotel_state.ser` and writes `rooms_snapshot.csv` and `bookings_snapshot.csv`. `DatabaseManager` provides an optional JDBC MySQL DAO template.

## How to Build & Run

### Option 1: Using Maven (Recommended)

```bash
cd java-hms
mvn test          # Runs the JUnit 5 suite (HotelTest)
mvn compile exec:java   # Launches the interactive console menu
```

### Option 2: Direct `javac` / `java` (Without Maven)

```bash
cd java-hms
mkdir -p out
javac -d out $(find src/main/java -name "*.java")
java -cp out com.hotel.Main
```

## Menu Options

1. **Add Room** — Register a `SingleRoom`, `DoubleRoom`, or `SuiteRoom`.
2. **View All Rooms** — List inventory sorted by room number with amenities.
3. **Book Room** — Search availability for a date range, validate guest details, prevent double-bookings, and issue an itemized booking receipt.
4. **Cancel Booking** — Cancel an active booking and release the room's date range.
5. **Check-Out & Generate Bill** — Attach incidentals (Room Service, Spa, Minibar), calculate 12% hospitality VAT, settle payment, and print the formatted invoice.
6. **View Reports & Bookings** — Display occupancy, realized revenue, projected revenue, and booking ledger.
7. **Save Data to Disk** — Persist serialized state and export CSV snapshots.
0. **Save & Exit** — Persist state and terminate the console loop.
