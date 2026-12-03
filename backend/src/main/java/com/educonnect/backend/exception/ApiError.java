package com.educonnect.backend.exception;

import java.time.Instant;

/**
 * Standard error payload returned by the REST API.
 */
public record ApiError(
        Instant timestamp,
        int status,
        String error,
        String message,
        String path
) {
}
