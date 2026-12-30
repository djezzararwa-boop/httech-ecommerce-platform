package org.projet.service;

import org.projet.dto.order.GuestCheckoutRequest;
import org.projet.entity.Order;
import org.projet.entity.User;
import org.projet.entity.CartItem;
import org.projet.entity.OrderStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public interface OrderService {

    Order createOrder(User user, GuestCheckoutRequest request);

    List<Order> getAllOrders();
    Order updateOrderStatus(Long orderId, OrderStatus newStatus);
    Order cancelOrder(Long orderId, User currentUser); // Annulation par un client ou admin
    Order cancelOrderByAdmin(Long orderId);            // Annulation directe par l'admin

    List<Order> getOrdersForCurrentUser(User user);
    public Map<String, Object> analyzeClientRisk(Long userId);

    List<Object[]> getTopSellingProducts();
    List<Object[]> getTopLoyalCustomers();
    public BigDecimal getTotalSalesForCurrentWeek();
    public BigDecimal getTotalSalesForCurrentMonth();
}