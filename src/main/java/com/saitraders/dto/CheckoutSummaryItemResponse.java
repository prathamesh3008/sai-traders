package com.saitraders.dto;

public class CheckoutSummaryItemResponse {
    private Long productId;
    private String name;
    private String weightId;
    private String weightLabel;
    private Double weightKg;
    private Integer quantity;
    private Double unitPrice;
    private Double lineTotal;

    public CheckoutSummaryItemResponse() {
    }

    public CheckoutSummaryItemResponse(Long productId, String name, String weightId, String weightLabel, Double weightKg, Integer quantity, Double unitPrice, Double lineTotal) {
        this.productId = productId;
        this.name = name;
        this.weightId = weightId;
        this.weightLabel = weightLabel;
        this.weightKg = weightKg;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.lineTotal = lineTotal;
    }

    public Long getProductId() {
        return productId;
    }

    public void setProductId(Long productId) {
        this.productId = productId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getWeightId() {
        return weightId;
    }

    public void setWeightId(String weightId) {
        this.weightId = weightId;
    }

    public String getWeightLabel() {
        return weightLabel;
    }

    public void setWeightLabel(String weightLabel) {
        this.weightLabel = weightLabel;
    }

    public Double getWeightKg() {
        return weightKg;
    }

    public void setWeightKg(Double weightKg) {
        this.weightKg = weightKg;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public Double getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(Double unitPrice) {
        this.unitPrice = unitPrice;
    }

    public Double getLineTotal() {
        return lineTotal;
    }

    public void setLineTotal(Double lineTotal) {
        this.lineTotal = lineTotal;
    }
}
