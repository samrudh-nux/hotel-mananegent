# Aurelia Grand — Spring Boot + MySQL + Bootstrap Hotel Management System

## Architecture (Spring MVC)
- `model/`: `Person` (abstract), `User`, `Location`, `Hotel`, `Room`, `Booking` (implements `Billable`), `Payment`, `Review`
- `repository/`: Spring Data JPA repositories with JPQL availability overlap queries
- `service/`: `HotelService` (separating `DEMO_CATALOG` vs `EXTERNAL_FEED`), `BookingService`, `UserService`
- `controller/`: `HomeController`, `AuthController`, `CustomerBookingController`, `AdminController`, `HotelApiController`
- `security/`: `SecurityConfig` with `BCryptPasswordEncoder` and role-based route protection (`CUSTOMER`, `STAFF`, `ADMIN`)
- `resources/sql/`: `schema.sql` & `data.sql`

## Running Locally with MySQL & Maven

1. Create and seed the MySQL database:
   ```bash
   mysql -u root -p < src/main/resources/sql/schema.sql
   mysql -u root -p < src/main/resources/sql/data.sql
   ```
2. Export database & optional Google Maps environment variables:
   ```bash
   export DB_URL="jdbc:mysql://localhost:3306/aurelia_hms?useSSL=false&serverTimezone=UTC"
   export DB_USERNAME="root"
   export DB_PASSWORD="your_mysql_password"
   export GOOGLE_MAPS_API_KEY="your_maps_api_key"
   ```
3. Run tests and start the Spring Boot server:
   ```bash
   mvn test
   mvn spring-boot:run
   ```
4. Open `http://localhost:8080` in your browser.
