package com.saitraders.controller;

import com.saitraders.entity.Order;
import com.saitraders.entity.Admin;
import com.saitraders.repository.AdminRepository;
import com.saitraders.service.OrderService;
import com.saitraders.service.ProductService;
import com.saitraders.util.InputSanitizer;
import jakarta.servlet.http.HttpSession;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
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

    @Autowired
    private PasswordEncoder passwordEncoder;

    @GetMapping("/login")
    public String loginPage(HttpSession session) {
        if (session.getAttribute("admin") != null) {
            return "redirect:/admin/dashboard";
        }
        return "admin-login";
    }

    @PostMapping("/login")
    public String login(@RequestParam String username, @RequestParam String password,
                        HttpSession session, HttpServletRequest request, Model model) {
        String safeUsername = InputSanitizer.sanitizeUsername(username);
        String safePassword = password == null ? "" : password.trim();

        if (safeUsername.isBlank() || safePassword.isBlank() || safePassword.length() > 255) {
            model.addAttribute("error", "Invalid username or password.");
            return "admin-login";
        }

        Admin admin = adminRepository.findByUsername(safeUsername).orElse(null);
        if (admin != null && matchesPassword(admin, safePassword)) {
            session.invalidate();
            HttpSession newSession = request.getSession(true);
            newSession.setAttribute("admin", safeUsername);
            newSession.setAttribute("lastActivity", System.currentTimeMillis());
            return "redirect:/admin/dashboard";
        }

        model.addAttribute("error", "Invalid username or password.");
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

    private boolean matchesPassword(Admin admin, String rawPassword) {
        String storedPassword = admin.getPassword() == null ? "" : admin.getPassword().trim();

        if (storedPassword.startsWith("$2a$") || storedPassword.startsWith("$2b$") || storedPassword.startsWith("$2y$")) {
            return passwordEncoder.matches(rawPassword, storedPassword);
        }

        if (storedPassword.equals(rawPassword)) {
            admin.setPassword(passwordEncoder.encode(rawPassword));
            adminRepository.save(admin);
            return true;
        }

        return false;
    }
}
