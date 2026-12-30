package org.projet.repository;

import org.projet.entity.Order;
import org.projet.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import org.springframework.data.domain.Pageable;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

//    List<Order> findByUser(User user);
//
//    List<Order> findByUserId(Long userId);
//

    @Query("SELECT DISTINCT o FROM Order o " +
            "LEFT JOIN FETCH o.items i " +
            "LEFT JOIN FETCH i.product p " +
            "LEFT JOIN FETCH p.category c " +
            "WHERE o.user.id = :userId")
    List<Order> findByUserIdWithItems(@Param("userId") Long userId);
    @Query("SELECT DISTINCT o FROM Order o " +
            "LEFT JOIN FETCH o.items i " +
            "LEFT JOIN FETCH i.product p " +
            "WHERE o.id = :orderId")
    Optional<Order> findByIdWithItems(@Param("orderId") Long orderId);
    @Query("SELECT i.product.name, SUM(i.quantity), i.product.price " +
            "FROM OrderItem i " +
            "GROUP BY i.product.id, i.product.name, i.product.price " +
            "ORDER BY SUM(i.quantity) DESC")
    List<Object[] > findTopSellingProductsData(Pageable pageable);
    @Query("SELECT o.firstName, o.lastName, o.email, SUM(o.totalPrice) " +
            "FROM Order o " +
            "WHERE o.status IN ('CONFIRMED', 'SHIPPED', 'DELIVERED') " +
            "GROUP BY o.firstName, o.lastName, o.email " +
            "ORDER BY SUM(o.totalPrice) DESC")
    List<Object[]> findTopLoyalCustomers(Pageable pageable);
}