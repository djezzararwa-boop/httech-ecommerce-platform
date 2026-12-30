package org.projet.entity;

public enum OrderStatus {
    PENDING,    // Commande reçue (En attente de traitement)
    CONFIRMED,  // Commande validée par l'admin
    SHIPPED,    // Matériel expédié (ou équipe en route pour l'installation)
    DELIVERED,  // Livré avec succès / Logiciel installé sur site
    CANCELLED,
    RETURNED
}