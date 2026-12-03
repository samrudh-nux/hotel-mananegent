package com.aurelia.hms.repository;

import com.aurelia.hms.model.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByHotelHotelIdOrderByCreatedAtDesc(Long hotelId);
}
