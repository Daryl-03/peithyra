package com.peithyra.api.debate.internal.domain.exceptions;

public class DebateCreatorCannotLeaveException extends RuntimeException {
    public DebateCreatorCannotLeaveException(String message) {
        super(message);
    }
}
