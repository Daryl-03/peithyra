package com.peithyra.api.debate.internal.adapters.scheduling;

import com.peithyra.api.debate.internal.application.dto.ActiveTurnForRecovery;
import com.peithyra.api.debate.internal.domain.events.ActiveTurnChanged;

import java.time.Instant;
import java.util.UUID;

public record TurnExpiration(
        UUID debateId,
        int turnNumber,
        int interventionNumber,
        Instant expiresAt
) {
    public static TurnExpiration from(ActiveTurnChanged event) {
        return new TurnExpiration(event.debateId(), event.turnNumber(), event.interventionNumber(), event.expiresAt());
    }

    public static TurnExpiration from(ActiveTurnForRecovery event) {
        return new TurnExpiration(event.debateId(), event.turnNumber(), event.interventionNumber(), event.expiresAt());
    }

}
