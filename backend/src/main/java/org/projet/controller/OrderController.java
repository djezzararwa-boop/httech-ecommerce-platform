package org.projet.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.projet.dto.order.GuestCheckoutRequest;
import org.projet.entity.*;
import org.projet.repository.OrderRepository;
import org.projet.service.OrderService;
import org.projet.service.UserService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;
    private final UserService userService;
    private final OrderRepository orderRepository;

    @PostMapping("/create")
    public ResponseEntity<Order> createOrder(@Valid @RequestBody GuestCheckoutRequest request) {
        User user = userService.getAuthenticatedUser();
        Order newOrder = orderService.createOrder(user, request);
        return ResponseEntity.ok(newOrder);
    }


    // admin

    @GetMapping("/admin/all")
    public ResponseEntity<List<Order>> getAllOrders() {
        List<Order> orders = orderService.getAllOrders();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(orders);
    }

    @PutMapping("/admin/{id}/status")
    public ResponseEntity<Map<String, String>> updateOrderStatus(
            @PathVariable Long id,
            @RequestParam("status") OrderStatus status) {


        Order updatedOrder = orderService.updateOrderStatus(id, status);

        Map<String, String> response = new HashMap<>();
        response.put("message", "Statut mis à jour avec succès");
        response.put("status", updatedOrder.getStatus().name());

        return ResponseEntity.ok(response);
    }


    @PutMapping("/{id}/cancel")
    public ResponseEntity<?> cancelOrder(@PathVariable Long id) {
        try {
            User currentUser = userService.getAuthenticatedUser();
            if (currentUser == null) {
                return ResponseEntity.status(401).body("❌ Erreur : Vous devez être connecté pour annuler une commande.");
            }

            Order cancelledOrder = orderService.cancelOrder(id, currentUser);
            return ResponseEntity.ok(cancelledOrder);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }


    @PutMapping("/admin/{id}/cancel")
    public ResponseEntity<?> cancelOrderByAdmin(@PathVariable Long id) {
        try {
            Order cancelledOrder = orderService.cancelOrderByAdmin(id);
            return ResponseEntity.ok(cancelledOrder);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/admin/client-risk/{userId}")
    public ResponseEntity<?> getClientRiskAnalysis(@PathVariable Long userId) {
        try {
            Map<String, Object> analysis = orderService.analyzeClientRisk(userId);
            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(analysis);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Erreur lors de l'analyse du risque client.");
        }
    }

    @PostMapping("/admin/client-risk/batch")
    public ResponseEntity<?> getBatchClientRisks(@RequestBody List<Long> userIds) {
        try {
            Map<Long, Map<String, Object>> batchAnalysis = new HashMap<>();
            if (userIds != null) {
                for (Long userId : userIds) {
                    try {
                        Map<String, Object> analysis = orderService.analyzeClientRisk(userId);
                        batchAnalysis.put(userId, analysis);
                    } catch (Exception e) {
                    }
                }
            }
            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(batchAnalysis);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Erreur lors de l'analyse groupée des risques clients.");
        }
    }

    @GetMapping("/admin/stats/top-products")
    public ResponseEntity<List<Map<String, Object>>> getTopSellingProducts() {
        Pageable pageable = PageRequest.of(0, 5);
        List<Object[]> results = orderRepository.findTopSellingProductsData(pageable);

        List<Map<String, Object>> topProducts = results.stream().map(row -> {
            Map<String, Object> productData = new HashMap<>();
            productData.put("name", row[0]);
            productData.put("totalQuantity", row[1]);
            productData.put("unitPrice", row[2]);
            return productData;
        }).collect(Collectors.toList());

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(topProducts);
    }

    @GetMapping("/admin/stats/top-customers")
    public ResponseEntity<List<Map<String, Object>>> getTopLoyalCustomers() {
        Pageable pageable = PageRequest.of(0, 5);
        List<Object[]> results = orderRepository.findTopLoyalCustomers(pageable);
        List<Map<String, Object>> customers = results.stream().map(row -> {
            Map<String, Object> customerData = new HashMap<>();

            String firstName = (String) row[0];
            String lastName = (String) row[1];

            String fullName = "";
            if (firstName != null) fullName += firstName;
            if (lastName != null) fullName += " " + lastName;
            if (fullName.trim().isEmpty()) fullName = "Client Anonyme";

            customerData.put("fullName", fullName.trim());
            customerData.put("email", row[2]);
            customerData.put("totalSpent", row[3]);

            return customerData;
        }).collect(Collectors.toList());

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(customers);
    }

    @GetMapping("/admin/stats/weekly-sales")
    public ResponseEntity<BigDecimal> getWeeklySales() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(orderService.getTotalSalesForCurrentWeek());
    }

    @GetMapping("/admin/stats/monthly-sales")
    public ResponseEntity<BigDecimal> getMonthlySales() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(orderService.getTotalSalesForCurrentMonth());
    }
}