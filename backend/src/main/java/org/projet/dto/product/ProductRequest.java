package org.projet.dto.product;

import lombok.Data;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Min;
import org.projet.entity.ProductType; // Assure-toi d'importer l'énumération

import java.math.BigDecimal;

@Data
public class ProductRequest {

    @NotBlank
    private String name;

    private String description;

    @NotNull
    @Positive
    private BigDecimal price;

    private BigDecimal oldPrice;

    @Min(0)
    private Integer stock; // Sera ignoré ou forcé à 0 dans le service si SOFTWARE

    @NotBlank
    private String sku;

    private String imageUrl;
    private String brand;

    private Long categoryId;

    @NotNull
    private ProductType type;

    private String videoDemoUrl;
    private String trialDownloadUrl;
    private boolean hasTrialVersion;
}