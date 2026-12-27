package com.peithyra.api.debate.internal.application.dto;

import com.peithyra.api.debate.internal.domain.ActiveTurn;

import java.time.Instant;
import java.util.UUID;

public record ActiveTurnForRecovery(
        UUID debateId,
        int turnNumber,
        int interventionNumber,
        Instant startedAt,
        int turnTimeLimitSeconds
) {

    public Instant expiresAt() {
        return ActiveTurn.turnExpiresAt(startedAt, turnTimeLimitSeconds);
    }
}
