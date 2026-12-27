package com.peithyra.api.debate.internal.domain.exceptions;

public class DebateNotWaitingException extends RuntimeException {
    public DebateNotWaitingException(String message) {
        super(message);
    }
}
