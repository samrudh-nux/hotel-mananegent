package com.aurelia.hms.repository;

import com.aurelia.hms.model.Payment;
import com.aurelia.hms.model.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, String> {
}
