package com.peithyra.api.debate.internal.application.dto.events;

import java.util.UUID;

public interface DebateEvent {
    String type();
    UUID debateId();
}
