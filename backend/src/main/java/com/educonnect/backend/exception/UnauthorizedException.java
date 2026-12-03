package com.educonnect.backend.exception;

/**
 * Thrown when authentication credentials are invalid or missing.
 */
public class UnauthorizedException extends RuntimeException {
    public UnauthorizedException(String message) {
        super(message);
    }
}
