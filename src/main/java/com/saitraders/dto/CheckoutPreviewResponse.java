package com.saitraders.dto;

import java.util.ArrayList;
import java.util.List;

public class CheckoutPreviewResponse {
    private Integer totalPacks;
    private Double totalWeightKg;
    private Double totalPrice;
    private String productDetails;
    private List<CheckoutSummaryItemResponse> items = new ArrayList<>();

    public CheckoutPreviewResponse() {
    }

    public Integer getTotalPacks() {
        return totalPacks;
    }

    public void setTotalPacks(Integer totalPacks) {
        this.totalPacks = totalPacks;
    }

    public Double getTotalWeightKg() {
        return totalWeightKg;
    }

    public void setTotalWeightKg(Double totalWeightKg) {
        this.totalWeightKg = totalWeightKg;
    }

    public Double getTotalPrice() {
        return totalPrice;
    }

    public void setTotalPrice(Double totalPrice) {
        this.totalPrice = totalPrice;
    }

    public String getProductDetails() {
        return productDetails;
    }

    public void setProductDetails(String productDetails) {
        this.productDetails = productDetails;
    }

    public List<CheckoutSummaryItemResponse> getItems() {
        return items;
    }

    public void setItems(List<CheckoutSummaryItemResponse> items) {
        this.items = items;
    }
}
