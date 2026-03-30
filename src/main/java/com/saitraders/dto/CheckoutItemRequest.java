package com.saitraders.dto;

public class CheckoutItemRequest {
    private Long productId;
    private String weightId;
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
