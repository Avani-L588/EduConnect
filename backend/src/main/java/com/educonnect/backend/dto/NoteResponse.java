package com.educonnect.backend.dto;

import java.time.LocalDate;

/**
 * API view of a study note including whether a downloadable PDF exists.
 */
public record NoteResponse(
        Long id,
        String subject,
        String fileName,
        LocalDate uploadedAt,
        String source,
        boolean downloadable
) {
}
