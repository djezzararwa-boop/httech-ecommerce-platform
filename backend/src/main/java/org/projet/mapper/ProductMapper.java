package org.projet.mapper;

import org.springframework.stereotype.Component;
import org.projet.dto.product.ProductAdminResponseDTO;
import org.projet.entity.Product;

@Component
public class ProductMapper {

    public ProductAdminResponseDTO toAdminDTO(Product product) {
        if (product == null) {
            return null;
        }

        ProductAdminResponseDTO dto = new ProductAdminResponseDTO();


        dto.setId(product.getId());
        dto.setName(product.getName());
        dto.setDescription(product.getDescription());
        dto.setPrice(product.getPrice());
        dto.setOldPrice(product.getOldPrice());
        dto.setSku(product.getSku());
        dto.setImageUrl(product.getImageUrl());
        dto.setCreatedAt(product.getCreatedAt());
        dto.setUpdatedAt(product.getUpdatedAt());


        dto.setType(product.getType());


        if (product.getType() == org.projet.entity.ProductType.SOFTWARE) {
            dto.setStock(0);
            dto.setBrand(null);
            dto.setVideoDemoUrl(product.getVideoDemoUrl());
            dto.setTrialDownloadUrl(product.getTrialDownloadUrl());
            dto.setHasTrialVersion(product.isHasTrialVersion());
        } else {
            dto.setStock(product.getStock());
            dto.setBrand(product.getBrand());
            dto.setVideoDemoUrl(null);
            dto.setTrialDownloadUrl(null);
            dto.setHasTrialVersion(false);
        }


        if (product.getCategory() != null) {
            dto.setCategoryId(product.getCategory().getId());

        } else {
            dto.setCategoryId(null);
        }

        return dto;
    }
}