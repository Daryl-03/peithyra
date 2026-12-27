package com.peithyra.api.debate.internal.domain.exceptions;

public class InvalidMessageContentException extends RuntimeException {
    public InvalidMessageContentException(String message) {
        super(message);
    }
}
