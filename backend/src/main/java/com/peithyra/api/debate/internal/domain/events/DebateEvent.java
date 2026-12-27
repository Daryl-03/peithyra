package com.peithyra.api.debate.internal.domain.events;

import java.util.UUID;

public sealed interface DebateEvent
        permits ActiveTurnChanged, DebateStatusChanged, MessageSent, ParticipantReadyChanged,
                ParticipantsChanged, ReactionChanged {
    UUID debateId();
}
