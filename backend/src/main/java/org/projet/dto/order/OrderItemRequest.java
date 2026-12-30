package org.projet.dto.order;

import lombok.Data;

@Data
public class OrderItemRequest {
    private Long productId;
    private Long id;
    private int quantity;
    public Long getEffectiveProductId() {
        return productId != null ? productId : id;
    }
}