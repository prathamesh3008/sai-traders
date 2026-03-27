package com.saitraders.repository;

import com.saitraders.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByCustomerNameContainingIgnoreCaseOrPhoneContaining(String customerName, String phone);
    List<Order> findByStatus(String status);
}
