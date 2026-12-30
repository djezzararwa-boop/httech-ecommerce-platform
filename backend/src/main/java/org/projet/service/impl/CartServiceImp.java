package org.projet.service.impl;

import org.projet.repository.*;
import org.projet.entity.*;
import org.projet.dto.cartitem.*;
import org.projet.service.CartService;
import org.projet.exception.*;
import lombok.RequiredArgsConstructor;
import org.projet.service.UserService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class CartServiceImp implements CartService {

   // private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final CartItemRepository cartItemRepository;
    private final UserService userService;


    @Override
    public void addProduct(CartItemRequest request) {
        User user = userService.getAuthenticatedUser();
        if (user == null) throw new UnauthorizedException("Connexion requise");

        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new ProductNotFoundException("Produit introuvable"));

        CartItem cartItem = cartItemRepository.findByUserAndProduct(user, product)
                .orElse(new CartItem(user, product, 0));


        if (product.getType() == ProductType.SOFTWARE) {
       cartItem.setQuantity(1);
        } else {

            cartItem.setQuantity(cartItem.getQuantity() + request.getQuantity());
        }


        cartItemRepository.save(cartItem);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CartItemResponseDTO> getCart() {
        User user = userService.getAuthenticatedUser();
        if (user == null) return Collections.emptyList();

        return cartItemRepository.findByUser(user).stream()
                .map(item -> {
                    BigDecimal unitPrice = item.getProduct().getPrice();
                    BigDecimal totalPrice = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));


                    return new CartItemResponseDTO(
                            item.getProduct().getId(),
                            item.getProduct().getName(),
                            item.getProduct().getImageUrl(),
                            unitPrice,
                            item.getQuantity(),
                            totalPrice,
                            item.getProduct().getType() // On récupère le type depuis le produit(hard ou soft)

                    );
                })
                .toList();
    }

    @Override
    public void updateQuantity(Long productId, int quantity) {
        User user = userService.getAuthenticatedUser();
        if (user == null) throw new UnauthorizedException("Connexion requise");

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ProductNotFoundException("Produit introuvable"));

        CartItem cartItem = cartItemRepository.findByUserAndProduct(user, product)
                .orElseThrow(() -> new RuntimeException("Produit non présent dans le panier"));


        if (product.getType() == ProductType.SOFTWARE) {
            cartItem.setQuantity(1);
        } else {
            cartItem.setQuantity(quantity);
        }

        cartItemRepository.save(cartItem);
    }

    @Override
    public void removeProduct(Long productId) {
        User user = userService.getAuthenticatedUser();
        if (user != null) {
            cartItemRepository.deleteByUserIdAndProductId(user.getId(), productId);
        }
    }

    @Override
    public void clearCart() {
        User user = userService.getAuthenticatedUser();
        if (user != null) cartItemRepository.deleteByUser(user);
    }
}