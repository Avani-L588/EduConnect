package com.educonnect.backend.dto;

import com.educonnect.backend.entity.Role;

/**
 * Response returned upon successful authentication.
 */
public record LoginResponse(
        String token,
        Long id,
        String name,
        String email,
        Role role
) {
}
