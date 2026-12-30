package org.projet.controller;

import lombok.RequiredArgsConstructor;
import org.projet.entity.StoreConfiguration;
import org.projet.repository.ProductRepository;
import org.projet.repository.StoreConfigurationRepository;
import org.projet.service.AiAssistantService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
public class AiController {

    private final AiAssistantService aiService;
    private final ProductRepository productRepository;
    private final StoreConfigurationRepository storeConfigurationRepository;

    @PostMapping("/chat")
    public ResponseEntity<?> chatWithAi(@RequestBody Map<String, String> request, Principal principal) {
        String userMessage = request.get("message");
 boolean isConnected = (principal != null);
        double memberDiscount = 0.0;

        if (isConnected) {
            memberDiscount = storeConfigurationRepository.findAll().stream()
                    .findFirst()
                    .map(StoreConfiguration::getMemberDiscount)
                    .orElse(0.0);
        }

       String siteProducts = productRepository.findAll().stream()
                .map(p -> {
                    String typeStr = (p.getType() != null) ? p.getType().name() : "HARDWARE";
                    return "- Nom: " + p.getName()
                            + " | Type: " + typeStr
                            + " | Prix: " + p.getPrice() + " DA"
                            + (p.getOldPrice() != null ? " | Ancien Prix: " + p.getOldPrice() + " DA" : "")
                            + " | Stock: " + p.getStock()
                            + (p.getDescription() != null ? " | Description/Spécifications: " + p.getDescription() : "")
                            + (typeStr.equals("SOFTWARE") ? " | Version d'essai dispo: " + (p.isHasTrialVersion() ? "Oui" : "Non") : "");
                })
                .reduce("", (acc, p) -> acc + "\n" + p);

        // 3. Contexte, directives strictes et gestion multilingue transmises à l'IA
        String siteContext = "CONTEXTE E-COMMERCE ET CATALOGUE :\n" +
                "- Statut utilisateur : " + (isConnected ? "Client Connecté (Membre avec " + memberDiscount + "% de remise automatique sur le total de sa commande)" : "Visiteur non connecté (Client Passager)") + "\n\n" +
                "LISTE DES PRODUITS DISPONIBLES :\n" + siteProducts + "\n\n" +
                "CONSIGNES STRICTES POUR TES RÉPONSES :\n" +
                "1. **Gestion de la langue** : Réponds toujours dans la même langue que celle utilisée par l'utilisateur dans sa question (Français, Arabe, ou Anglais).\n" +
                "2. Ne mentionne jamais explicitement des messages robotiques comme 'Statut utilisateur' ou 'Visiteur de passe'. Sois naturel et commercial.\n" +
                "3. Si l'utilisateur demande des **logiciels**, filtre et liste uniquement les produits de type **SOFTWARE**. S'il n' y en a pas, dis-le clairement.\n" +
                "4. Si l'utilisateur demande du **matériel**, filtre et liste uniquement les produits de type **HARDWARE**.\n" +
                "5. Si le client est connecté, rappelle-lui subtilement ou applique mentalement la réduction membre de " + memberDiscount + "% lorsqu'il s'intéresse aux tarifs.\n" +
                "6. Pour identifier le produit le plus cher ou répondre aux questions de comparaison, analyse rigoureusement tous les prix de la liste ci-dessus."+
                "7. Si l'utilisateur recherche un composant spécifique (comme '16GB','8GB','disk','carte graphique', 'RAM', 'SSD', etc.), analyse attentivement la **Description/Spécifications** de chaque produit pour lui proposer le bon modèle (par exemple, le Dell Pro 16 avec ses 16GB DDR5).\n";
        String aiResponse = aiService.askAssistant(userMessage, siteContext);

        return ResponseEntity.ok(Map.of("response", aiResponse));
    }
}