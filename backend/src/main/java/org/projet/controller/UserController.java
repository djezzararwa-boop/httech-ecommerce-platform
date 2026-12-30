package org.projet.controller;

import lombok.RequiredArgsConstructor;
import org.projet.dto.user.UserUpdateDto;
import org.projet.entity.Order;
import org.projet.entity.User;
import org.projet.service.OrderService;
import org.projet.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final OrderService orderService;

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUserProfile(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "success", false,
                    "message", "Utilisateur non authentifié"
            ));
        }

        try {
            User user = userService.getAuthenticatedUser();
            if (user == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                        "success", false,
                        "message", "Utilisateur introuvable"
                ));
            }
            System.out.println(">>> DEBUG CITY ENVOYEE : " + user.getCity());

            return ResponseEntity.ok(Map.of(
                    "username", user.getUsername() != null ? user.getUsername() : "",
                    "email", user.getEmail() != null ? user.getEmail() : "",
                    "firstName", user.getFirstName() != null ? user.getFirstName() : "",
                    "lastName", user.getLastName() != null ? user.getLastName() : "",
                    "phone", user.getPhone() != null ? user.getPhone() : "",
                    "address", user.getAddress() != null ? user.getAddress() : "",
                    "city", user.getCity() != null ? user.getCity() : ""
            ));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                    "success", false,
                    "message", "Erreur lors de la récupération du profil : " + e.getMessage()
            ));
        }
    }

    @PutMapping("/profile/update")
    public ResponseEntity<?> updateProfile(@RequestBody UserUpdateDto updateDto) {
        try {
            User currentUser = userService.getAuthenticatedUser();
            if (currentUser == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Non autorisé"));
            }


            userService.updateClientProfile(
                    currentUser.getEmail(),
                    updateDto.getPhone(),
                    updateDto.getAddress(),
                    updateDto.getCity()
            );

            return ResponseEntity.ok(Map.of("message", "Profil mis à jour avec succès."));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/my-orders")
    public ResponseEntity<List<Order>> getMyOrders() {
        User user = userService.getAuthenticatedUser();
        if (user == null) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(orderService.getOrdersForCurrentUser(user));
    }
}