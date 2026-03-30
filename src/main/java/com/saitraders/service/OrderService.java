package com.saitraders.service;

import com.saitraders.dto.CheckoutItemRequest;
import com.saitraders.dto.CheckoutPreviewResponse;
import com.saitraders.dto.CheckoutRequest;
import com.saitraders.dto.CheckoutSubmitResponse;
import com.saitraders.dto.CheckoutSummaryItemResponse;
import com.saitraders.entity.Order;
import com.saitraders.entity.Product;
import com.saitraders.repository.OrderRepository;
import com.saitraders.util.InputSanitizer;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private static final String WHATSAPP_NUMBER = "919637324010";
    private static final Map<String, WeightOption> WEIGHT_OPTIONS = Map.of(
            "250g", new WeightOption("250g", "250 gm", 0.25, false),
            "500g", new WeightOption("500g", "500 gm", 0.50, false),
            "750g", new WeightOption("750g", "750 gm", 0.75, false),
            "1kg", new WeightOption("1kg", "1 kg", 1.0, false),
            "1_5kg", new WeightOption("1_5kg", "1.5 kg", 1.5, false),
            "2kg", new WeightOption("2kg", "2 kg", 2.0, false),
            "bulk", new WeightOption("bulk", "Bulk Order (> 2 kg)", 0.0, true)
    );

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ProductService productService;

    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    public List<Order> searchOrders(String query) {
        String safeQuery = InputSanitizer.sanitizeText(query, 100);
        return orderRepository.findByCustomerNameContainingIgnoreCaseOrPhoneContaining(safeQuery, safeQuery);
    }

    public List<Order> filterByStatus(String status) {
        return orderRepository.findByStatus(status);
    }

    public Optional<Order> getOrderById(Long id) {
        return orderRepository.findById(id);
    }

    public Order saveOrder(Order order) {
        return orderRepository.save(order);
    }

    public void deleteOrder(Long id) {
        orderRepository.deleteById(id);
    }

    public long getTotalOrders() {
        return orderRepository.count();
    }

    public Double getTotalRevenue() {
        return orderRepository.findAll().stream()
                .filter(o -> "Completed".equalsIgnoreCase(o.getStatus()))
                .mapToDouble(Order::getTotalPrice)
                .sum();
    }

    public CheckoutPreviewResponse previewCheckout(CheckoutRequest request) {
        List<PreparedCheckoutItem> preparedItems = prepareCheckoutItems(request);

        CheckoutPreviewResponse response = new CheckoutPreviewResponse();
        response.setItems(preparedItems.stream()
                .map(item -> new CheckoutSummaryItemResponse(
                        item.product().getId(),
                        item.product().getName(),
                        item.weightOption().id(),
                        item.weightOption().label(),
                        item.weightOption().weightKg(),
                        item.quantity(),
                        item.unitPrice(),
                        item.lineTotal()
                ))
                .collect(Collectors.toCollection(ArrayList::new)));
        response.setTotalPacks(preparedItems.stream().mapToInt(PreparedCheckoutItem::quantity).sum());
        response.setTotalWeightKg(preparedItems.stream().mapToDouble(PreparedCheckoutItem::totalWeightKg).sum());
        response.setTotalPrice(preparedItems.stream().mapToDouble(PreparedCheckoutItem::lineTotal).sum());
        response.setProductDetails(preparedItems.stream()
                .map(item -> item.product().getName() + " (" + item.quantity() + " x " + item.weightOption().label() + ")")
                .collect(Collectors.joining(", ")));
        return response;
    }

    public CheckoutSubmitResponse submitCheckout(CheckoutRequest request) {
        validateCheckoutCustomer(request);
        request.setCustomerName(InputSanitizer.sanitizeText(request.getCustomerName(), 120));
        request.setPhone(InputSanitizer.sanitizePhone(request.getPhone()));
        request.setAddress(InputSanitizer.sanitizeText(request.getAddress(), 500));

        CheckoutPreviewResponse preview = previewCheckout(request);
        Order order = new Order();
        order.setCustomerName(request.getCustomerName().trim());
        order.setPhone(request.getPhone().trim());
        order.setAddress(request.getAddress() == null ? "" : request.getAddress().trim());
        order.setProductDetails(preview.getProductDetails());
        order.setTotalQuantity(roundWeight(preview.getTotalWeightKg()));
        order.setTotalPrice(preview.getTotalPrice());
        order.setPaymentMethod(normalizePaymentMethod(request.getPaymentMethod()));
        order.setStatus("Pending");

        Order savedOrder = saveOrder(order);
        String whatsappUrl = buildWhatsappUrl(savedOrder, preview);
        return new CheckoutSubmitResponse(savedOrder.getId(), whatsappUrl);
    }

    private List<PreparedCheckoutItem> prepareCheckoutItems(CheckoutRequest request) {
        if (request == null || request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException("Add at least one item before checkout.");
        }

        return request.getItems().stream().map(item -> {
            if (item.getProductId() == null) {
                throw new IllegalArgumentException("Product id is required.");
            }

            Product product = productService.getProductById(item.getProductId())
                    .orElseThrow(() -> new IllegalArgumentException("Product not found with id " + item.getProductId()));

            WeightOption weightOption = WEIGHT_OPTIONS.getOrDefault(item.getWeightId(), WEIGHT_OPTIONS.get("1kg"));
            int quantity = item.getQuantity() == null || item.getQuantity() < 1 ? 1 : item.getQuantity();
            double unitPrice = weightOption.bulkOrder() ? 0.0 : product.getPrice() * weightOption.weightKg();
            double totalWeight = weightOption.bulkOrder() ? 0.0 : weightOption.weightKg() * quantity;
            double lineTotal = weightOption.bulkOrder() ? 0.0 : unitPrice * quantity;

            return new PreparedCheckoutItem(product, weightOption, quantity, unitPrice, totalWeight, lineTotal);
        }).collect(Collectors.toCollection(ArrayList::new));
    }

    private void validateCheckoutCustomer(CheckoutRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Checkout request is required.");
        }

        String customerName = request.getCustomerName() == null ? "" : request.getCustomerName().trim();
        String phone = InputSanitizer.sanitizePhone(request.getPhone());

        if (customerName.isEmpty()) {
            throw new IllegalArgumentException("Full name is required.");
        }

        if (!phone.matches("^[6-9]\\d{9}$")) {
            throw new IllegalArgumentException("Enter a valid 10-digit mobile number.");
        }
    }

    private String normalizePaymentMethod(String paymentMethod) {
        String normalized = paymentMethod == null ? "" : paymentMethod.trim();
        if ("Online UPI".equalsIgnoreCase(normalized)) {
            return "Online UPI";
        }
        return "Cash on Delivery";
    }

    private String buildWhatsappUrl(Order savedOrder, CheckoutPreviewResponse preview) {
        String paymentMethod = normalizePaymentMethod(savedOrder.getPaymentMethod());
        StringBuilder message = new StringBuilder("*New Order - Sai Traders*\n\n");
        message.append("*Order ID:* ").append(savedOrder.getId()).append("\n");
        message.append("*Customer:* ").append(savedOrder.getCustomerName()).append("\n");
        message.append("*Mobile:* ").append(savedOrder.getPhone()).append("\n");
        message.append("*Address:* ")
                .append(savedOrder.getAddress() == null || savedOrder.getAddress().isBlank() ? "Not provided" : savedOrder.getAddress())
                .append("\n");
        message.append("*Payment:* ").append(paymentMethod).append("\n");
        if ("Online UPI".equals(paymentMethod)) {
            message.append("*Payment Status:* Paid successfully online\n");
            message.append("*Note:* I am sending my payment screenshot in WhatsApp.\n");
        }
        message.append("\n*Order Items*\n");

        preview.getItems().forEach(item -> {
            message.append("- *").append(item.getName()).append("*\n");
            message.append("  Pack: ").append(item.getWeightLabel()).append("\n");
            message.append("  Packs: ").append(item.getQuantity()).append("\n");
            if (!"bulk".equals(item.getWeightId())) {
                message.append("  Total Weight: ").append(formatWeight(item.getWeightKg() * item.getQuantity())).append("\n");
                message.append("  Price: ").append(formatCurrency(item.getLineTotal())).append("\n");
            } else {
                message.append("  Quantity: More than 2 kg\n");
            }
        });

        message.append("\n*Total Packs:* ").append(preview.getTotalPacks());
        message.append("\n*Total Weight:* ").append(formatWeight(preview.getTotalWeightKg()));
        message.append("\n*Grand Total:* ").append(formatCurrency(preview.getTotalPrice()));
        if ("Online UPI".equals(paymentMethod)) {
            message.append("\n\nPayment completed successfully. Please verify after I attach the screenshot.");
        } else {
            message.append("\n\nPlease confirm this order.");
        }

        return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + URLEncoder.encode(message.toString(), StandardCharsets.UTF_8);
    }

    private String formatCurrency(Double value) {
        double safeValue = value == null ? 0.0 : value;
        return String.format(Locale.ENGLISH, "INR %.0f", safeValue);
    }

    private String formatWeight(Double weightKg) {
        double safeWeight = weightKg == null ? 0.0 : weightKg;
        if (safeWeight > 0 && safeWeight < 1) {
            return Math.round(safeWeight * 1000) + " gm";
        }
        if (Math.floor(safeWeight) == safeWeight) {
            return String.format(Locale.ENGLISH, "%.0f kg", safeWeight);
        }
        return String.format(Locale.ENGLISH, "%.2f kg", safeWeight).replace(".00", "").replaceAll("0 kg$", " kg");
    }

    private Double roundWeight(Double value) {
        double safeValue = value == null ? 0.0 : value;
        return Math.round(safeValue * 100.0) / 100.0;
    }

    private record WeightOption(String id, String label, Double weightKg, boolean bulkOrder) {
    }

    private record PreparedCheckoutItem(
            Product product,
            WeightOption weightOption,
            Integer quantity,
            Double unitPrice,
            Double totalWeightKg,
            Double lineTotal
    ) {
    }
}
