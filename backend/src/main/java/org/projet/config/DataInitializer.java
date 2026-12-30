package org.projet.config;

import org.projet.entity.Role;
import org.projet.entity.User;
import org.projet.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        // Création du compte admin
        createAccountIfNotFound("admin", "admin@projet.dz", "admin123", Role.ROLE_ADMIN);

        // Création du compte useer
        createAccountIfNotFound("user1", "user@projet.dz", "user123", Role.ROLE_USER);
    }

    private void createAccountIfNotFound(String username, String email, String password, Role role) {
        if (userRepository.findByEmail(email).isEmpty()) {
            User user = User.builder()
                    .username(username)
                    .email(email)
                    .password(passwordEncoder.encode(password))
                    .roles(Set.of(role))
                    .active(true)
                    .build();

            userRepository.save(user);
            System.out.println(">> Compte créé : " + email + " | Username: " + username + " [Rôle: " + role.name() + "]");
        }
    }
}