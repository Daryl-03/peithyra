package com.peithyra.api.debate.internal.domain.exceptions;

public class TurnNotActiveException extends RuntimeException {
    public TurnNotActiveException(String message) {
        super(message);
    }
}
