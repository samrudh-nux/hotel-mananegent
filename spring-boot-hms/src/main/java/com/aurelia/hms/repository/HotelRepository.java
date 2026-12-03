package com.aurelia.hms.repository;

import com.aurelia.hms.model.Hotel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface HotelRepository extends JpaRepository<Hotel, Long> {

    @Query("""
        SELECT DISTINCT h FROM Hotel h
        WHERE (:city IS NULL OR LOWER(h.location.city) LIKE LOWER(CONCAT('%', :city, '%'))
               OR LOWER(h.name) LIKE LOWER(CONCAT('%', :city, '%')))
          AND (:dataSource IS NULL OR h.dataSource = :dataSource)
    """)
    List<Hotel> searchHotels(@Param("city") String city, @Param("dataSource") Hotel.DataSource dataSource);
}
