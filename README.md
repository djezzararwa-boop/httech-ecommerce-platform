# HT TECH E-Commerce Engine

> **Projet académique.** Cette application a été réalisée dans un cadre pédagogique. Elle n'a aucune vocation commerciale.

Plateforme e-commerce de **logiciels et de matériel informatique**, développée avec **Angular 19**, **Spring Boot 3.3.3** et **PostgreSQL**.

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Aperçu de l'application](#aperçu-de-lapplication)
- [Technologies](#technologies)
- [Lancement en local](#lancement-en-local)
- [Lancement avec Docker](#lancement-avec-docker)

## Fonctionnalités

### Côté client

- **Catalogue et panier :** consultation des produits et gestion du panier.
- **Remises membres :** les réductions sont réservées aux clients connectés et prises en compte dans le total affiché.
- **Remplissage automatique :** pour un client connecté, le nom, le prénom, l'e-mail, le téléphone et l'adresse sont pré-remplis. Un visiteur les saisit manuellement et ne bénéficie pas de la remise.
- **Commande :** envoi de la commande au serveur, puis confirmation.
- **Assistant IA :** recommandation de produits selon le besoin et le budget.

### Côté administrateur

- **Tableau de bord :** suivi des ventes, des meilleurs produits et des meilleurs clients.
- **Catalogue :** ajout de logiciels et de matériel.
- **Commandes :** suivi des statuts et signalement des clients à risque.
- **Remises :** réglage du taux et de la période de validité.

## Aperçu de l'application

### Espace client

#### Création de compte

<img width="2940" height="1594" alt="Formulaire de création de compte" src="https://github.com/user-attachments/assets/89357255-37c1-4d14-bc91-f310cc84ac45" />

Le visiteur crée son compte en renseignant ses coordonnées et sa wilaya. L'inscription donne accès à l'espace membre et à ses avantages.

#### Catalogue des logiciels

<img width="2940" height="1594" alt="Catalogue des logiciels" src="https://github.com/user-attachments/assets/91315666-8c87-47ba-8c46-4480dcb9de35" />

Les logiciels de gestion sont présentés avec leur description et leur prix remisé. La recherche, le tri et le filtre de prix facilitent la sélection.

#### Catalogue du matériel

<img width="2940" height="1594" alt="Catalogue du matériel informatique" src="https://github.com/user-attachments/assets/81a50a52-d64b-4c08-994a-222beb81f4be" />

Le membre consulte le matériel disponible avec le stock en temps réel. L'ancien prix, la remise et le prix final sont affichés clairement.

#### Finalisation de la commande

<img width="2940" height="1594" alt="Page de finalisation de la commande" src="https://github.com/user-attachments/assets/f5475eb8-7dcb-4f47-81d4-7c065e2754f5" />

Les coordonnées du membre sont pré-remplies. Le récapitulatif détaille le sous-total, la remise et le total net, avec paiement à la livraison.

#### Assistant IA

<img width="590" height="784" alt="Assistant IA" src="https://github.com/user-attachments/assets/63bff3f9-1d13-47a4-bf86-be45646f963e" />

L'assistant propose des produits adaptés au besoin et au budget du client, en tenant compte de sa remise.

### Espace administrateur

#### Tableau de bord

<img width="2940" height="1594" alt="Tableau de bord administrateur" src="https://github.com/user-attachments/assets/016f32a2-5f1c-46ad-8f25-2857978448d8" />

Il réunit les ventes de la semaine et du mois, les produits les plus vendus et les meilleurs clients.

#### Commandes en attente

<img width="1470" height="799" alt="Commandes en attente de traitement" src="https://github.com/user-attachments/assets/6b1e8dfd-8137-45a6-b64b-70f599620302" />

L'administrateur valide ou refuse une commande en un clic. Une alerte signale les clients ayant un historique élevé de retours ou d'annulations.

#### Gestion des commandes

<img width="2940" height="1588" alt="Liste des commandes" src="https://github.com/user-attachments/assets/1f4a6781-73ee-4a36-9496-b0f14725ed22" />

Toutes les commandes sont listées de la plus récente à la plus ancienne. Elles peuvent être filtrées par statut et mises à jour.

#### Ajout d'un logiciel

<img width="2940" height="1588" alt="Formulaire d'ajout d'un logiciel" src="https://github.com/user-attachments/assets/b56b66e8-bb82-4a88-9ca5-bb91ed1f8dc7" />

La référence (SKU) est générée automatiquement. Une démonstration gratuite, envoyée par e-mail, peut être activée.

#### Ajout d'un matériel

<img width="2940" height="1446" alt="Formulaire d'ajout d'un matériel" src="https://github.com/user-attachments/assets/e078bcb5-8a1e-40b6-926e-70e04208156e" />

Le formulaire s'adapte au matériel physique avec la catégorie, la marque et le stock initial.

#### Gestion des remises

<img width="2940" height="1588" alt="Configuration de la remise membre" src="https://github.com/user-attachments/assets/02faed3b-f47b-4c5f-adda-f8837361c47d" />

L'administrateur définit le pourcentage de remise et, au besoin, sa période de validité.

## Technologies

| Partie | Technologie |
|---|---|
| Frontend | Angular 19 |
| Backend | Spring Boot 3.3.3 (Java 17) |
| Base de données | PostgreSQL |
| Déploiement local | Docker Compose, Nginx |

## Lancement en local

### Prérequis

Java 17, Maven, Node.js (version compatible avec Angular 19) et PostgreSQL.

### Backend

Configurez les variables d'environnement (base de données, JWT, e-mail, API Gemini), puis :

```bash
cd backend
mvn spring-boot:run
```

Le port dépend de votre configuration locale (`8082` par exemple si `8080` est occupé).

### Frontend

```bash
cd frontend
npm install
npx ng serve
```

L'application est accessible sur `http://localhost:4200`.

## Lancement avec Docker

Créez un fichier `.env` à la racine avec les variables requises, puis :

```bash
docker compose up -d --build
```

L'application est accessible sur `http://localhost`.
