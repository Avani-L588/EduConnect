package com.educonnect.backend.exception;

/**
 * Thrown when creating a duplicate unique record.
 */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
