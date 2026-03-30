package com.saitraders.controller;

import com.saitraders.dto.CheckoutPreviewResponse;
import com.saitraders.dto.CheckoutRequest;
import com.saitraders.dto.CheckoutSubmitResponse;
import jakarta.validation.Valid;
import com.saitraders.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Autowired
    private OrderService orderService;

    @PostMapping("/preview")
    public ResponseEntity<?> previewCheckout(@Valid @RequestBody CheckoutRequest request) {
        try {
            CheckoutPreviewResponse response = orderService.previewCheckout(request);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    @PostMapping("/checkout")
    public ResponseEntity<?> checkout(@Valid @RequestBody CheckoutRequest request) {
        try {
            CheckoutSubmitResponse response = orderService.submitCheckout(request);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        } catch (Exception exception) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Failed to place order.");
        }
    }
}
