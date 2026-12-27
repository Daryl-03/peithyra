package com.peithyra.api.debate.internal.domain.events;

import com.peithyra.api.debate.internal.domain.DebateStatus;

import java.time.Instant;
import java.util.UUID;

public record DebateStatusChanged(UUID debateId, DebateStatus newStatus, Instant changedAt) implements DebateEvent {
}
