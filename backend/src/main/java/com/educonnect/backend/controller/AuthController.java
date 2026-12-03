package com.educonnect.backend.controller;

import com.educonnect.backend.dto.LoginRequest;
import com.educonnect.backend.dto.LoginResponse;
import com.educonnect.backend.dto.UserSummary;
import com.educonnect.backend.security.TokenPrincipal;
import com.educonnect.backend.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Authentication endpoints for student and admin portals.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public UserSummary currentUser(@AuthenticationPrincipal TokenPrincipal principal) {
        return new UserSummary(
                principal.userId(),
                principal.name(),
                principal.email(),
                principal.role()
        );
    }
}
