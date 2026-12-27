package com.peithyra.api.debate.internal.domain.exceptions;

public class NotParticipantTurnException extends RuntimeException {
    public NotParticipantTurnException(String message) {
        super(message);
    }
}
