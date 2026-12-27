package com.peithyra.api.debate.internal.domain.events;

import com.peithyra.api.debate.internal.domain.ReactionChange;

import java.util.UUID;

public record ReactionChanged(UUID debateId, UUID messageId, ReactionChange change) implements DebateEvent {
}
