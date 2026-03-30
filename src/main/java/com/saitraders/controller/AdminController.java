package com.saitraders.controller;

import com.saitraders.entity.Order;
import com.saitraders.repository.AdminRepository;
import com.saitraders.service.OrderService;
import com.saitraders.service.ProductService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Controller
@RequestMapping("/admin")
public class AdminController {

    @Autowired
    private AdminRepository adminRepository;

    @Autowired
    private ProductService productService;

    @Autowired
    private OrderService orderService;

    @GetMapping("/login")
    public String loginPage(HttpSession session) {
        if (session.getAttribute("admin") != null) {
            return "redirect:/admin/dashboard";
        }
        return "admin-login";
    }

    @PostMapping("/login")
    public String login(@RequestParam String username, @RequestParam String password,
                        HttpSession session, Model model) {
        if (adminRepository.findByUsernameAndPassword(username, password).isPresent()) {
            session.setAttribute("admin", username);
            return "redirect:/admin/dashboard";
        }
        model.addAttribute("error", "Invalid credentials. Please use admin/admin.");
        return "admin-login";
    }

    @GetMapping("/logout")
    public String logout(HttpSession session) {
        session.invalidate();
        return "redirect:/admin/login";
    }

    @GetMapping("/dashboard")
    public String dashboard(HttpSession session, Model model) {
        if (session.getAttribute("admin") == null) {
            return "redirect:/admin/login";
        }
        model.addAttribute("stats", buildStatsPayload());
        model.addAttribute("products", productService.getAllProducts());
        model.addAttribute("orders", orderService.getAllOrders());
        return "admin-dashboard";
    }

    // --- API Endpoints for Dashboard Stats & Orders ---

    @GetMapping("/api/stats")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getStats(HttpSession session) {
        if (session.getAttribute("admin") == null) return ResponseEntity.status(401).build();

        return ResponseEntity.ok(buildStatsPayload());
    }

    @GetMapping("/api/bootstrap")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getBootstrapData(HttpSession session) {
        if (session.getAttribute("admin") == null) return ResponseEntity.status(401).build();

        Map<String, Object> payload = new HashMap<>();
        payload.put("stats", buildStatsPayload());
        payload.put("products", productService.getAllProducts());
        payload.put("orders", orderService.getAllOrders());
        return ResponseEntity.ok(payload);
    }

    @GetMapping("/api/orders")
    @ResponseBody
    public ResponseEntity<List<Order>> getOrders(HttpSession session, @RequestParam(required = false) String query) {
        if (session.getAttribute("admin") == null) return ResponseEntity.status(401).build();

        if (query != null && !query.isEmpty()) {
            return ResponseEntity.ok(orderService.searchOrders(query));
        }
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    @PutMapping("/api/orders/{id}/status")
    @ResponseBody
    public ResponseEntity<Order> updateOrderStatus(HttpSession session, @PathVariable Long id, @RequestBody Map<String, String> statusMap) {
        if (session.getAttribute("admin") == null) return ResponseEntity.status(401).build();

        return orderService.getOrderById(id).map(order -> {
            order.setStatus(statusMap.get("status"));
            return ResponseEntity.ok(orderService.saveOrder(order));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/api/orders/{id}")
    @ResponseBody
    public ResponseEntity<Void> deleteOrder(HttpSession session, @PathVariable Long id) {
        if (session.getAttribute("admin") == null) return ResponseEntity.status(401).build();

        orderService.deleteOrder(id);
        return ResponseEntity.ok().build();
    }

    private Map<String, Object> buildStatsPayload() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalProducts", productService.getTotalProducts());
        stats.put("totalOrders", orderService.getTotalOrders());
        stats.put("totalRevenue", orderService.getTotalRevenue());
        stats.put("lowStockCount", productService.getLowStockCount());
        return stats;
    }
}
