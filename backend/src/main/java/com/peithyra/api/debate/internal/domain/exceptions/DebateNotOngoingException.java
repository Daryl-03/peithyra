package com.peithyra.api.debate.internal.domain.exceptions;

public class DebateNotOngoingException extends RuntimeException {
    public DebateNotOngoingException(String message) {
        super(message);
    }
}
