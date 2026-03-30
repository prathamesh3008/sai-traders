package com.saitraders.dto;

public class CheckoutSubmitResponse {
    private Long orderId;
    private String whatsappUrl;

    public CheckoutSubmitResponse() {
    }

    public CheckoutSubmitResponse(Long orderId, String whatsappUrl) {
        this.orderId = orderId;
        this.whatsappUrl = whatsappUrl;
    }

    public Long getOrderId() {
        return orderId;
    }

    public void setOrderId(Long orderId) {
        this.orderId = orderId;
    }

    public String getWhatsappUrl() {
        return whatsappUrl;
    }

    public void setWhatsappUrl(String whatsappUrl) {
        this.whatsappUrl = whatsappUrl;
    }
}
