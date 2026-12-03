package com.educonnect.backend.security;

import com.educonnect.backend.entity.Role;

/**
 * Authenticated principal extracted from a verified Bearer token.
 */
public record TokenPrincipal(
        Long userId,
        String email,
        String name,
        Role role
) {
}
