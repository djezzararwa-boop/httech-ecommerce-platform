package org.projet.service.impl;

import org.projet.dto.order.GuestCheckoutRequest;
import org.projet.dto.order.OrderItemRequest;
import org.projet.entity.*;
import org.projet.repository.*;
import org.projet.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import jakarta.transaction.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class OrderServiceImpl implements OrderService {

    @Autowired private OrderRepository orderRepository;
    @Autowired private OrderItemRepository orderItemRepository;
    @Autowired private CartItemRepository cartItemRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private StoreConfigurationRepository storeConfigurationRepository;

    private static final Logger log = LoggerFactory.getLogger(OrderServiceImpl.class);

    @Override
    @Transactional
    public Order createOrder(User user, GuestCheckoutRequest request) {
        Order order = new Order();
        order.setFirstName(request.getFirstName());
        order.setLastName(request.getLastName());
        order.setPhone(request.getPhone());
        order.setShippingAddress(request.getShippingAddress());

        //Gestion automatique de la ville / wilaya
        if (user != null) {
            order.setUser(user);
            order.setEmail(user.getEmail());

            if (request.getCity() != null && !request.getCity().trim().isEmpty()) {
                order.setCity(request.getCity().trim());
            } else {
                order.setCity(user.getCity());
            }
        } else {
            order.setEmail(request.getEmail());
            order.setCity(request.getCity());
        }

        order.setDeliveryMethod(request.getDeliveryMethod());
        order.setStatus(OrderStatus.PENDING);

        BigDecimal totalBrut = BigDecimal.ZERO;
        List<OrderItem> orderItems = new ArrayList<>();

        for (OrderItemRequest itemRequest : request.getItems()) {
            Long prodId = itemRequest.getEffectiveProductId();

            if (prodId == null) {
                throw new RuntimeException("Erreur : ID produit manquant dans le panier.");
            }

            Product product = productRepository.findById(prodId)
                    .orElseThrow(() -> new RuntimeException("Produit introuvable : " + prodId));

            int requestedQty = itemRequest.getQuantity();

            if (product.getType() == ProductType.SOFTWARE) {
                product.setStock(0);
            }

            BigDecimal itemTotal = product.getPrice().multiply(BigDecimal.valueOf(requestedQty));
            totalBrut = totalBrut.add(itemTotal);

            OrderItem io = new OrderItem();
            io.setProduct(product);
            io.setProductName(product.getName());
            io.setUnitPrice(product.getPrice());
            io.setQuantity(requestedQty);
            io.setOrder(order);
            orderItems.add(io);
        }

        order.setItems(orderItems);

        String clientNote = (request.getOrderNotes() != null) ? request.getOrderNotes() : "";

        if (user != null) {
            LocalDateTime now = LocalDateTime.now();

            double discountPercentage = storeConfigurationRepository.findAll().stream()
                    .findFirst()
                    .filter(config -> {
                        boolean isAfterStart = config.getDiscountStartDate() == null || !now.isBefore(config.getDiscountStartDate());
                        boolean isBeforeEnd = config.getDiscountEndDate() == null || !now.isAfter(config.getDiscountEndDate());
                        return isAfterStart && isBeforeEnd;
                    })
                    .map(StoreConfiguration::getMemberDiscount)
                    .orElse(0.0);

            order.setOrderNotes("[Client Membre - " + discountPercentage + "%] " + clientNote);

            BigDecimal discountFactor = BigDecimal.valueOf(discountPercentage).divide(new BigDecimal("100"));
            BigDecimal remise = totalBrut.multiply(discountFactor);

            order.setTotalPrice(totalBrut.subtract(remise));
        } else {
            order.setOrderNotes("[Client Passager] " + clientNote);
            order.setTotalPrice(totalBrut);
        }

        Order savedOrder = orderRepository.save(order);

        if (user != null) {
            cartItemRepository.deleteByUser(user);
        }

        return savedOrder;
    }

    @Override
    @Transactional
    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    @Override
    @Transactional
    public Order updateOrderStatus(Long orderId, OrderStatus newStatus) {
        log.info("Tentative de mise à jour du statut de la commande ID [{}] vers le statut [{}]", orderId, newStatus);

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> {
                    log.error("Échec : Commande introuvable avec l'ID [{}]", orderId);
                    return new RuntimeException("Commande introuvable");
                });

        OrderStatus oldStatus = order.getStatus();
        log.info("Commande #[{}] - Statut actuel en base : [{}] -> Nouveau statut demandé : [{}]", orderId, oldStatus, newStatus);

        if (oldStatus == OrderStatus.RETURNED) {
            log.warn("Action bloquée : Tentative de modifier la commande #[{}] qui est déjà au statut RETOURNEE.", orderId);
            throw new RuntimeException("Impossible de modifier le statut : cette commande a déjà été retournée.");
        }

        if (oldStatus == OrderStatus.DELIVERED && newStatus == OrderStatus.CANCELLED) {
            log.warn("Action bloquée : Tentative d'annuler la commande #[{}] qui a déjà été livrée.", orderId);
            throw new RuntimeException("Impossible d'annuler une commande qui a déjà été livrée.");
        }

        if (newStatus == OrderStatus.CONFIRMED && oldStatus != OrderStatus.CONFIRMED) {
            log.info("Traitement de la confirmation de la commande #[{}] : Déduction des stocks en cours...", orderId);
            for (OrderItem item : order.getItems()) {
                Product product = item.getProduct();
                if (product.getType() != ProductType.SOFTWARE) {
                    if (product.getStock() < item.getQuantity()) {
                        log.error("Stock insuffisant pour le produit [{}] (ID: {}). Stock actuel: {}, Quantité demandée: {}",
                                product.getName(), product.getId(), product.getStock(), item.getQuantity());
                        throw new RuntimeException("Stock insuffisant pour : " + product.getName());
                    }
                    int oldStock = product.getStock();
                    product.setStock(oldStock - item.getQuantity());
                    log.info("Stock mis à jour pour [{}]: {} -> {} (-{})",
                            product.getName(), oldStock, product.getStock(), item.getQuantity());
                }
            }
        } else if (oldStatus == OrderStatus.CONFIRMED && (newStatus == OrderStatus.CANCELLED || newStatus == OrderStatus.PENDING)) {
            log.info("Restitution des stocks pour la commande #[{}] suite à un passage de CONFIRMEE à [{}]", orderId, newStatus);
            for (OrderItem item : order.getItems()) {
                Product product = item.getProduct();
                if (product.getType() != ProductType.SOFTWARE) {
                    int oldStock = product.getStock();
                    product.setStock(oldStock + item.getQuantity());
                    log.info("Stock restitué pour [{}]: {} -> {} (+{})",
                            product.getName(), oldStock, product.getStock(), item.getQuantity());
                }
            }
        } else if (newStatus == OrderStatus.RETURNED) {
            if (oldStatus != OrderStatus.DELIVERED) {
                log.warn("Échec du retour : La commande #[{}] ne peut pas être retournée car son statut actuel est [{}] (Requis: LIVREE)", orderId, oldStatus);
                throw new RuntimeException("Le produit ne peut être retourné que si son statut actuel est 'LIVREE'. Statut actuel : " + oldStatus);
            }

            log.info("Traitement du retour client pour la commande #[{}] : Réintégration des stocks en cours...", orderId);
            for (OrderItem item : order.getItems()) {
                Product product = item.getProduct();
                if (product.getType() != ProductType.SOFTWARE && product.getStock() != null && product.getStock() < 99999) {
                    int oldStock = product.getStock();
                    product.setStock(oldStock + item.getQuantity());
                    log.info("Stock réintégré (Retour) pour [{}]: {} -> {} (+{})",
                            product.getName(), oldStock, product.getStock(), item.getQuantity());
                }
            }

            String existingNotes = order.getOrderNotes() != null ? order.getOrderNotes() : "";
            order.setOrderNotes(existingNotes + " [RETOURNÉ - Stocks réintégrés avec succès]");
            log.info("Notes de la commande #[{}] mises à jour avec la mention de retour.", orderId);
        }

        order.setStatus(newStatus);
        Order savedOrder = orderRepository.save(order);

        log.info("Succès : Le statut de la commande #[{}] a été mis à jour avec succès vers [{}]", orderId, newStatus);
        return savedOrder;
    }

    @Override
    @Transactional
    public Order cancelOrder(Long orderId, User currentUser) {
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new RuntimeException("❌ Erreur : Commande introuvable avec l'ID " + orderId));

        if (currentUser != null) {
            boolean isAdmin = currentUser.getRoles().stream()
                    .anyMatch(r -> r == Role.ROLE_ADMIN || r.name().equalsIgnoreCase("ROLE_ADMIN") || r.name().equalsIgnoreCase("ADMIN"));

            if (!isAdmin) {
                if (order.getUser() == null || !order.getUser().getId().equals(currentUser.getId())) {
                    throw new RuntimeException("🚫 Accès refusé : Vous n'êtes pas autorisé à annuler cette commande.");
                }
            }
        }

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new RuntimeException("⚠️ Cette commande a déjà été annulée.");
        }
        if (order.getStatus() == OrderStatus.DELIVERED) {
            throw new RuntimeException("🚫 Impossible d'annuler une commande qui a déjà été livrée (utilisez le retour si besoin).");
        }
        if (order.getStatus() == OrderStatus.SHIPPED) {
            throw new RuntimeException("🚫 Impossible d'annuler une commande en cours de livraison.");
        }

        if (order.getStatus() == OrderStatus.CONFIRMED) {
            for (OrderItem item : order.getItems()) {
                Product product = item.getProduct();
                if (product != null && product.getType() != ProductType.SOFTWARE) {
                    if (product.getStock() != null && product.getStock() < 99999) {
                        int oldStock = product.getStock();
                        product.setStock(oldStock + item.getQuantity());
                        log.info("Stock recrédité (annulation d'une commande confirmée) pour [{}]: {} -> {} (+{})",
                                product.getName(), oldStock, product.getStock(), item.getQuantity());
                    }
                }
            }
        } else {
            log.info("Commande #[{}] annulée depuis le statut [{}]. Aucun stock n'avait été retiré, donc aucune restitution nécessaire.",
                    orderId, order.getStatus());
        }

        order.setStatus(OrderStatus.CANCELLED);

        String existingNotes = order.getOrderNotes() != null ? order.getOrderNotes() : "";
        order.setOrderNotes(existingNotes + " [ANNULÉE]");

        return orderRepository.save(order);
    }

    @Override
    @Transactional
    public Order cancelOrderByAdmin(Long orderId) {
        return cancelOrder(orderId, null);
    }

    @Override
    @Transactional
    public Map<String, Object> analyzeClientRisk(Long userId) {
        List<Order> userOrders = orderRepository.findByUserIdWithItems(userId);

        long totalOrders = userOrders.size();
        long cancelledOrders = userOrders.stream().filter(o -> o.getStatus() == OrderStatus.CANCELLED).count();
        long deliveredOrders = userOrders.stream().filter(o -> o.getStatus() == OrderStatus.DELIVERED).count();
        long returnedOrders = userOrders.stream().filter(o -> o.getStatus() == OrderStatus.RETURNED).count();

        Map<String, Object> riskAnalysis = new HashMap<>();
        riskAnalysis.put("totalOrders", totalOrders);
        riskAnalysis.put("cancelledOrders", cancelledOrders);
        riskAnalysis.put("deliveredOrders", deliveredOrders);
        riskAnalysis.put("returnedOrders", returnedOrders);

        boolean isHighRisk = (returnedOrders >= 3) || (cancelledOrders >= 3);
        riskAnalysis.put("isHighRisk", isHighRisk);

        String prediction = "Faible risque de retour ou d'annulation";
        if (isHighRisk) {
            if (returnedOrders >= 3) {
                double returnRate = totalOrders > 0 ? (double) returnedOrders / totalOrders * 100 : 0;
                prediction = String.format("⚠️ Risque Élevé : Taux de retour anormalement élevé de %.1f%% (%d retours sur %d total).", returnRate, returnedOrders, totalOrders);
            } else {
                double cancellationRate = totalOrders > 0 ? (double) cancelledOrders / totalOrders * 100 : 0;
                prediction = String.format("⚠️ Risque Élevé : Taux d'annulation de %.1f%% (%d annulées sur %d total).", cancellationRate, cancelledOrders, totalOrders);
            }
        }
        riskAnalysis.put("predictionMessage", prediction);

        return riskAnalysis;
    }

    @Override
    @Transactional
    public List<Order> getOrdersForCurrentUser(User user) {
        return orderRepository.findByUserIdWithItems(user.getId());
    }

    @Override
    public List<Object[]> getTopSellingProducts() {
        return orderItemRepository.findTopSellingProducts(PageRequest.of(0, 5));
    }

    @Override
    public List<Object[]> getTopLoyalCustomers() {
        return orderRepository.findTopLoyalCustomers(PageRequest.of(0, 5));
    }

    @Override
    public BigDecimal getTotalSalesForCurrentWeek() {
        List<Order> orders = orderRepository.findAll();
        return orders.stream()
                .filter(o -> o.getStatus() == OrderStatus.CONFIRMED ||
                        o.getStatus() == OrderStatus.SHIPPED ||
                        o.getStatus() == OrderStatus.DELIVERED)
                .map(Order::getTotalPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    @Override
    public BigDecimal getTotalSalesForCurrentMonth() {
        List<Order> orders = orderRepository.findAll();
        return orders.stream()
                .filter(o -> o.getStatus() == OrderStatus.CONFIRMED ||
                        o.getStatus() == OrderStatus.SHIPPED ||
                        o.getStatus() == OrderStatus.DELIVERED)
                .map(Order::getTotalPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}