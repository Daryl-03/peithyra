package com.peithyra.api.debate.internal.domain.events;

import com.peithyra.api.debate.internal.domain.ActiveTurn;

import java.time.Instant;
import java.util.UUID;

public record ActiveTurnChanged(
        UUID debateId,
        int turnNumber,
        int interventionNumber,
        Instant startedAt,
        Instant expiresAt
) implements DebateEvent {

    public static ActiveTurnChanged from(ActiveTurn activeTurn, Instant expiresAt) {
        return new ActiveTurnChanged(
                activeTurn.debateId(),
                activeTurn.turnNumber(),
                activeTurn.interventionNumber(),
                activeTurn.startedAt(),
                expiresAt
        );
    }
}
