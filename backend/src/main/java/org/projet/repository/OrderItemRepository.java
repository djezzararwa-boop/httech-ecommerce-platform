package org.projet.repository;

import org.projet.entity.OrderItem;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    // Requête JPQL pour obtenir le Top des produits vendus
    // On sélectionne l'identifiant du produit, son nom, et la somme totale des quantités vendues
    @Query("SELECT oi.product.id, oi.productName, SUM(oi.quantity) AS totalVendu " +
            "FROM OrderItem oi " +
            "WHERE oi.product IS NOT NULL " + // Sécurité si un produit a été supprimé
            "GROUP BY oi.product.id, oi.productName " +
            "ORDER BY totalVendu DESC")
    List<Object[]> findTopSellingProducts(Pageable pageable);
}