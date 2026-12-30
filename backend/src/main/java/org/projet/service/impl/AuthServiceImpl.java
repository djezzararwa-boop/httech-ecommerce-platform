package org.projet.service.impl;

import org.projet.dto.auth.JwtResponse;
import org.projet.dto.auth.LoginRequest;
import org.projet.dto.auth.RegisterRequest;
import org.projet.entity.Role;
import org.projet.entity.User;
import org.projet.exception.UserAlreadyExistsException;
import org.projet.repository.UserRepository;
import org.projet.security.JwtUtils;
import org.projet.service.AuthService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AuthServiceImpl implements AuthService {

    //Logger pour traiter OWASP A09 (Journalisation des événements de sécurité)
    private static final Logger logger = LoggerFactory.getLogger(AuthServiceImpl.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;

    public AuthServiceImpl(UserRepository userRepository,
                           PasswordEncoder passwordEncoder,
                           JwtUtils jwtUtils) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtils = jwtUtils;
    }

    @Override
    @Transactional
    public User register(RegisterRequest request) {
        logger.info("Tentative d'inscription pour l'email : {}", request.getEmail());

        // Vérification si l'email existe déjà
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            logger.warn("Échec d'inscription : L'email est déjà utilisé -> {}", request.getEmail());
            throw new UserAlreadyExistsException("Email already in use");
        }


        if (request.getEmail() == null || request.getEmail().trim().isEmpty()) {
            throw new IllegalArgumentException("Email is required");
        }
        if (request.getPassword() == null || request.getPassword().trim().isEmpty()) {
            throw new IllegalArgumentException("Password is required");
        }
        if (request.getFirstName() == null || request.getFirstName().trim().isEmpty()) {
            throw new IllegalArgumentException("First name is required");
        }
        if (request.getLastName() == null || request.getLastName().trim().isEmpty()) {
            throw new IllegalArgumentException("Last name is required");
        }
        if (request.getCity() == null || request.getCity().trim().isEmpty()) {
            logger.warn("Échec d'inscription : Wilaya/Ville manquante pour l'email -> {}", request.getEmail());
            throw new IllegalArgumentException("La wilaya est obligatoire pour l'inscription");
        }


        String generatedUsername = request.getFirstName().trim() + " " + request.getLastName().trim();
        if (userRepository.existsByUsername(generatedUsername)) {
            generatedUsername = generatedUsername + " " + (System.currentTimeMillis() % 1000);
        }


        User user = new User();
        user.setUsername(generatedUsername);
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        user.setPhone(request.getPhone());
        user.setAddress(request.getAddress());
        user.setCity(request.getCity().trim());
        user.setActive(request.getActive() != null ? request.getActive() : true);
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());


        user.getRoles().add(Role.ROLE_USER);

        User savedUser = userRepository.save(user);
        logger.info("Compte créé avec succès pour l'utilisateur : {}", savedUser.getEmail());

        return savedUser;
    }

    @Override
    public JwtResponse login(LoginRequest request) {
        logger.info("Tentative de connexion pour l'email : {}", request.getEmail());

        User user = userRepository.findByEmail(request.getEmail())
                .orElseGet(() -> {
                    logger.warn("ÉCHEC DE CONNEXION : Aucun compte associé à l'email -> {}", request.getEmail());
                    return null;
                });

       if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            if (user != null) {
                logger.warn("ÉCHEC DE CONNEXION : Mot de passe incorrect pour l'email -> {}", request.getEmail());
            }
            throw new RuntimeException("Invalid email or password");
        }

       List<String> roles = user.getRoles()
                .stream()
                .map(Enum::name)
                .collect(Collectors.toList());

        String token = jwtUtils.generateToken(user.getEmail(), roles);

        logger.info("Connexion réussie pour l'utilisateur : {} (Rôles : {})", user.getEmail(), roles);

       return new JwtResponse(
                token,
                user.getUsername(),
                user.getRoles()
                        .stream()
                        .map(Enum::name)
                        .collect(Collectors.toSet())
        );
    }
}