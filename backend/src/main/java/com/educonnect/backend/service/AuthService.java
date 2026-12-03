package com.educonnect.backend.service;

import com.educonnect.backend.dto.LoginRequest;
import com.educonnect.backend.dto.LoginResponse;
import com.educonnect.backend.entity.Role;
import com.educonnect.backend.entity.User;
import com.educonnect.backend.exception.UnauthorizedException;
import com.educonnect.backend.repository.UserRepository;
import com.educonnect.backend.security.TokenService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Handles portal authentication and automatic student account provisioning.
 */
@Service
public class AuthService {

    public static final String DEFAULT_STUDENT_PASSWORD = "Student@123";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            TokenService tokenService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password.");
        }

        if (request.role() != null && user.getRole() != request.role()) {
            throw new UnauthorizedException("This account does not have " + request.role().name().toLowerCase() + " portal access.");
        }

        String token = tokenService.generateToken(user);
        return new LoginResponse(token, user.getId(), user.getName(), user.getEmail(), user.getRole());
    }

    @Transactional
    public void ensureStudentAccount(String name, String email) {
        String normalizedEmail = email.trim().toLowerCase();
        if (!userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            User user = new User(
                    name.trim(),
                    normalizedEmail,
                    passwordEncoder.encode(DEFAULT_STUDENT_PASSWORD),
                    Role.STUDENT
            );
            userRepository.save(user);
        }
    }
}
