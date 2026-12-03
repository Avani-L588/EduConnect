package com.educonnect.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record CreateAssignmentRequest(
        @NotBlank(message = "Assignment title is required.")
        String title,

        @NotBlank(message = "Subject is required.")
        String subject,

        @NotNull(message = "Submission deadline is required.")
        LocalDate deadline
) {
}
