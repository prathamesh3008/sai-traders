package com.saitraders.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public class CheckoutItemRequest {
    @NotNull
    private Long productId;

    @Pattern(regexp = "^(250g|500g|750g|1kg|1_5kg|2kg|bulk)$")
    private String weightId;

    @NotNull
    @Min(1)
    private Integer quantity;

    public CheckoutItemRequest() {
    }

    public CheckoutItemRequest(Long productId, String weightId, Integer quantity) {
        this.productId = productId;
        this.weightId = weightId;
        this.quantity = quantity;
    }

    public Long getProductId() {
        return productId;
    }

    public void setProductId(Long productId) {
        this.productId = productId;
    }

    public String getWeightId() {
        return weightId;
    }

    public void setWeightId(String weightId) {
        this.weightId = weightId;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }
}
