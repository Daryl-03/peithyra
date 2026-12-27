package com.peithyra.api.debate.internal.domain.events;

import com.peithyra.api.debate.internal.domain.DebateStatus;

import java.util.UUID;

public record ParticipantsChanged(UUID debateId, DebateStatus newStatus) implements DebateEvent {
}
