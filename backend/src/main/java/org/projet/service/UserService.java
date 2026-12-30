package org.projet.service;

import org.projet.dto.auth.RegisterRequest;
import org.projet.entity.User;

public interface UserService {
    User getAuthenticatedUser();
    void requestPasswordReset(String email);
    void resetPassword(String token, String newPassword);
    User updateClientProfile(String email, String phone, String address, String city);
}
