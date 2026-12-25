package com.peithyra.api.debate.internal.application.dto.events;

import com.peithyra.api.debate.internal.domain.DebateStatus;

import java.time.Instant;
import java.util.UUID;

public record DebateStatusChanged(UUID debateId, DebateStatus newStatus, Instant startedAt) implements DebateEvent {

    @Override
    public String type() {
        return "debate_status_changed";
    }
}
