package com.peithyra.api.debate.internal.application.port.out;

import com.peithyra.api.debate.internal.domain.events.DebateEvent;

import java.util.List;

public interface DebateEventPublisher {
    void publish(DebateEvent event);

    default void publishAll(List<DebateEvent> events) {
        events.forEach(this::publish);
    }
}
