package com.peithyra.api.debate.internal.adapters.events;

import com.peithyra.api.debate.internal.application.dto.events.DebateEvent;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
public class StompEventPublisher implements DebateEventPublisher {
    private final SimpMessagingTemplate simpTemplate;
    private static final String DESTINATION_PREFIX = "/topic/debates/";

    public StompEventPublisher(SimpMessagingTemplate simpTemplate) {
        this.simpTemplate = simpTemplate;
    }

    @Override
    public void publish(DebateEvent event) {
        simpTemplate.convertAndSend(DESTINATION_PREFIX + event.debateId(), event);
    }
}
