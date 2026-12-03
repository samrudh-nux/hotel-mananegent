package com.aurelia.hms.service;

import com.aurelia.hms.model.User;
import com.aurelia.hms.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public User registerCustomer(String fullName, String email, String rawPassword, String phone, String address) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }
        if (rawPassword == null || rawPassword.length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters long.");
        }

        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPhone(phone);
        user.setAddress(address);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(User.Role.CUSTOMER);
        return userRepository.save(user);
    }

    @Transactional
    public User updateProfile(User user, String fullName, String phone, String address, String profilePhoto) {
        user.setFullName(fullName);
        user.setPhone(phone);
        user.setAddress(address);
        user.setProfilePhoto(profilePhoto);
        return userRepository.save(user);
    }

    @Transactional
    public void changePassword(User user, String currentRaw, String nextRaw) {
        if (!passwordEncoder.matches(currentRaw, user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }
        if (nextRaw == null || nextRaw.length() < 8) {
            throw new IllegalArgumentException("New password must be at least 8 characters.");
        }
        user.setPasswordHash(passwordEncoder.encode(nextRaw));
        userRepository.save(user);
    }

    @Transactional
    public void deactivateAccount(User user) {
        user.setActive(false);
        userRepository.save(user);
    }
}
