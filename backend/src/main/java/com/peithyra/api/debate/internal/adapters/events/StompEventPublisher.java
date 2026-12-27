package com.peithyra.api.debate.internal.adapters.events;

import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.domain.events.ActiveTurnChanged;
import com.peithyra.api.debate.internal.domain.events.DebateEvent;
import com.peithyra.api.debate.internal.domain.events.DebateStatusChanged;
import com.peithyra.api.debate.internal.domain.events.MessageSent;
import com.peithyra.api.debate.internal.domain.events.ParticipantReadyChanged;
import com.peithyra.api.debate.internal.domain.events.ParticipantsChanged;
import com.peithyra.api.debate.internal.domain.events.ReactionChanged;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.Map;

@Component
public class StompEventPublisher implements DebateEventPublisher {
    private final SimpMessagingTemplate simpTemplate;
    private static final String DESTINATION_PREFIX = "/topic/debates/";

    private final ApplicationEventPublisher events;

    public StompEventPublisher(SimpMessagingTemplate simpTemplate, ApplicationEventPublisher events) {
        this.simpTemplate = simpTemplate;
        this.events = events;
    }

    @Override
    public void publish(DebateEvent event) {
        events.publishEvent(event);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void broadcast(DebateEvent event) {
        Object body = payload(event);
        simpTemplate.convertAndSend(DESTINATION_PREFIX + event.debateId(), body);
    }

    @SuppressWarnings("java:S1192")
    private static Map<String, Object> payload(DebateEvent event) {
        return switch (event) {
            case ParticipantsChanged(var debateId, var newStatus) -> Map.of(
                    "type", "participants_changed", "debateId", debateId, "newStatus", newStatus);
            case ParticipantReadyChanged(var debateId, var participantId, var isReady) -> Map.of(
                    "type", "participant_ready_changed", "debateId", debateId,
                    "participantId", participantId, "isReady", isReady);
            case DebateStatusChanged(var debateId, var newStatus, var changedAt) -> Map.of(
                    "type", "debate_status_changed", "debateId", debateId,
                    "newStatus", newStatus, "changedAt", changedAt);
            case ActiveTurnChanged(var debateId, var turnNumber, var interventionNumber, var startedAt, _) -> Map.of(
                    "type", "active_turn_changed", "debateId", debateId,
                    "turnNumber", turnNumber, "interventionNumber", interventionNumber,
                    "startedAt", startedAt);
            case ReactionChanged(var debateId, var messageId, var change) -> Map.of(
                    "type", "reaction_changed", "debateId", debateId,
                    "messageId", messageId, "changes", change.deltas());
            case MessageSent(var debateId, var messageId, var userId, var content, var createdAt) -> Map.of(
                    "type", "message_sent", "debateId", debateId, "messageId", messageId,
                    "userId", userId, "content", content, "createdAt", createdAt);
        };
    }
}
