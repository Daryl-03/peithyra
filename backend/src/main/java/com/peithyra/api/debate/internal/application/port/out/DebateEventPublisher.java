package com.peithyra.api.debate.internal.application.port.out;

import com.peithyra.api.debate.internal.application.dto.events.DebateEvent;

public interface DebateEventPublisher {
    void publish(DebateEvent event);
}
