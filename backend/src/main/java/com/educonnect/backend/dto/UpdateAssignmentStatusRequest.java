package com.educonnect.backend.dto;

import jakarta.validation.constraints.NotBlank;

public record UpdateAssignmentStatusRequest(
        @NotBlank(message = "Status is required.")
        String status
) {
}
