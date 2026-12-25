package com.peithyra.api.debate.internal.domain.events;

import java.util.UUID;

public record MessageSent(
        String content,
        UUID userId,
        UUID debateId
) implements DebateEvent {
}
