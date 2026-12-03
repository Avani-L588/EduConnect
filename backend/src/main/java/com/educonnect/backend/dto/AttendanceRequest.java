package com.educonnect.backend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AttendanceRequest(
        @NotBlank(message = "Subject is required.")
        String subject,

        @NotNull(message = "Attended classes count is required.")
        @Min(value = 0, message = "Attended classes cannot be negative.")
        Integer attended,

        @NotNull(message = "Total classes count is required.")
        @Min(value = 0, message = "Total classes cannot be negative.")
        Integer total
) {
}
