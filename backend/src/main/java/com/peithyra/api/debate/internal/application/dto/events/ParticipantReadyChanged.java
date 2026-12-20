package com.peithyra.api.debate.internal.application.dto.events;

import java.util.UUID;

public record ParticipantReadyChanged(UUID debateId,UUID participantId, boolean isReady) implements DebateEvent {

    @Override
    public String type() {
        return "participant_ready_changed";
    }
}
