package com.peithyra.api.debate.internal.domain.events;

import java.time.Instant;
import java.util.UUID;

public record MessageSent(
        UUID debateId,
        UUID messageId,
        UUID userId,
        String content,
        Instant createdAt
) implements DebateEvent {
}
