package com.educonnect.backend.exception;

/**
 * Thrown when client input violates business validation rules.
 */
public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) {
        super(message);
    }
}
