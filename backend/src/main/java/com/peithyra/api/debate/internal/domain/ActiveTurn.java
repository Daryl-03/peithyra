package com.peithyra.api.debate.internal.domain;

import java.time.Instant;
import java.util.UUID;

public record ActiveTurn(
        UUID debateId,
        int turnNumber,
        int interventionNumber,
        Instant startedAt
) {

    private static final int GRACE_PERIOD_MILLI_SECONDS = 500;

    public boolean isParticipantTurn(DebateSide side) {
        if (interventionNumber % 2 == 1) {
            return side == DebateSide.FOR;
        } else {
            return side == DebateSide.AGAINST;
        }
    }

    public ActiveTurn nextTurn(int maxInterventionsPerTurn, int maxTurns, Instant now) {
        if (interventionNumber < maxInterventionsPerTurn) {
            return new ActiveTurn(debateId, turnNumber, interventionNumber + 1, now);
        }
        if (turnNumber < maxTurns) {
            return new ActiveTurn(debateId, turnNumber + 1, 1, now);
        }

        return null;
    }

    public static Instant turnDeadline(Instant startedAt, int turnTimeLimitSeconds) {
        return startedAt.plusSeconds(turnTimeLimitSeconds);
    }

    public static Instant turnExpiresAt(Instant startedAt, int turnTimeLimitSeconds) {
        return turnDeadline(startedAt, turnTimeLimitSeconds).plusMillis(GRACE_PERIOD_MILLI_SECONDS);
    }
}
