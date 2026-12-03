package com.educonnect.backend.dto;

import com.educonnect.backend.entity.Role;

/**
 * Public summary of the currently authenticated user.
 */
public record UserSummary(
        Long id,
        String name,
        String email,
        Role role
) {
}
