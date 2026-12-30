package org.projet.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Table(name = "store_configurations")
@Data
public class StoreConfiguration {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Double memberDiscount = 0.0;
    @Column(nullable = true)
    private LocalDateTime discountStartDate;

   @Column(nullable = true)
    private LocalDateTime discountEndDate;
}
