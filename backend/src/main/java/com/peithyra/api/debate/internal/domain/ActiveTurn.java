package com.peithyra.api.debate.internal.domain;

import java.time.Instant;
import java.util.UUID;

public record ActiveTurn(
        UUID debateId,
        int turnNumber,
        int interventionNumber,
        Instant startedAt
) {
}
