package com.peithyra.api.debate.internal.application.dto;

import com.peithyra.api.debate.internal.domain.DebateStatus;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record DebateSummary(
        UUID id,
        String proposition,
        DebateStatus status,
        UUID creatorId,
        Instant createdAt,
        int numberOfTurns,
        @Nullable Integer currentTurnNumber,
        List<ParticipantSummary> participantViewList
) {
}
