package org.projet.dto.order;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;
import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class GuestCheckoutRequest {

    @NotBlank(message = "Le prénom est obligatoire")
    private String firstName;

    @NotBlank(message = "Le nom est obligatoire")
    private String lastName;

    @NotBlank(message = "L'adresse de livraison est obligatoire")
    private String shippingAddress;

    @NotBlank(message = "La wilaya est obligatoire")
    @JsonProperty("city")
    private String city;


    public void setWilaya(String wilaya) {
        if ((this.city == null || this.city.trim().isEmpty()) && wilaya != null) {
            this.city = wilaya;
        }
    }

    @NotBlank(message = "Le numéro de téléphone est obligatoire")
    private String phone;

    @NotBlank(message = "L'email est obligatoire")
    @Email(message = "Format d'email invalide")
    private String email;

    private String orderNotes;

    private String deliveryMethod;

    @Valid
    @NotEmpty(message = "Le panier ne peut pas être vide")
    private List<OrderItemRequest> items;
}