package com.educonnect.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Request payload for creating a student record.
 */
public record CreateStudentRequest(
        @NotBlank(message = "Student name is required.")
        String name,

        @NotBlank(message = "Student email is required.")
        @Email(message = "Please enter a valid student email address.")
        String email,

        String usn,
        String department,
        String semester
) {
}
