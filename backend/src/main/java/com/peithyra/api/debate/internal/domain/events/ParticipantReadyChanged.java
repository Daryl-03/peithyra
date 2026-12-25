package com.peithyra.api.debate.internal.domain.events;

import java.util.UUID;

public record ParticipantReadyChanged(UUID debateId, UUID participantId, boolean isReady) implements DebateEvent {
}
