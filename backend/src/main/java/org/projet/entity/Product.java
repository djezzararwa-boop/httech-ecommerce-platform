package org.projet.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "product")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(columnDefinition = "TEXT")
    @JsonIgnore
    private String description;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(precision = 10, scale = 2)
    private BigDecimal oldPrice;

    @Column(columnDefinition = "int default 0")
    private Integer stock; // Restera à 0 ou ignoré pour le Software

    @Column(unique = true, length = 100)
    private String sku;

    @Column(columnDefinition = "TEXT")
    @JsonIgnore
    private String imageUrl;

    @Column(length = 100)
    private String brand;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @ManyToOne
    @JoinColumn(name = "category_id")
    private Category category;

    @OneToMany(mappedBy = "product")
    @JsonIgnore
    private List<CartItem> cartItems;

    @OneToMany(mappedBy = "product")
    @JsonIgnore
    private List<OrderItem> orderItems;

    // CHAMPS AJOUTÉS POUR LE SOFT

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProductType type = ProductType.HARDWARE; // Par défaut, c'est du matériel

    @Column(columnDefinition = "TEXT")
    @JsonIgnore
    private String videoDemoUrl; // URL YouTube intégrée (Iframe) pour voir le logiciel (ex: GFS)

    @Column(columnDefinition = "TEXT")
    @JsonIgnore
    private String trialDownloadUrl;

    @Column(nullable = false)
    private boolean hasTrialVersion = false; // Flag rapide (true/false) pour savoir s'il y a un Trial


    // Bloc JPA standard pour initialiser automatiquement les dates si ce n'est pas déjà fait ailleurs
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}