package com.educonnect.backend.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateMarkRequest(
        @NotBlank(message = "Student name is required.")
        String student,

        @NotBlank(message = "Subject is required.")
        String subject,

        @NotNull(message = "Marks score is required.")
        @DecimalMin(value = "0.0", message = "Marks must be between 0 and 100.")
        @DecimalMax(value = "100.0", message = "Marks must be between 0 and 100.")
        Double score
) {
}
