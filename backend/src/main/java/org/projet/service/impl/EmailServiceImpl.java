package org.projet.service.impl;

import lombok.RequiredArgsConstructor;
import org.projet.service.EmailService;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;

    @Override
    public void sendPasswordResetEmail(String toEmail, String token) {
        String resetUrl = "http://localhost:4200/reset-password?token=" + token;

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(toEmail);
        message.setSubject("Réinitialisation de votre mot de passe - httech");
        message.setText("Bonjour,\n\nPour réinitialiser votre mot de passe, veuillez cliquer sur le lien ci-dessous :\n"
                + resetUrl + "\n\nCe lien est valide pendant 1 heure.\n\nSi vous n'avez pas demandé cette modification, veuillez ignorer cet e-mail.");

        mailSender.send(message);
    }
}