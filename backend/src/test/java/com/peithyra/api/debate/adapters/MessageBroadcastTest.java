package com.peithyra.api.debate.adapters;

import com.peithyra.api.debate.internal.adapters.events.StompEventPublisher;
import com.peithyra.api.debate.internal.domain.*;
import com.peithyra.api.debate.internal.domain.events.MessageSent;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.mockito.Mockito.*;

class MessageBroadcastTest {
    @Test
    void broadcastsTheSameIdAndTimeAsTheMessageInHistory() {
        var author = UUID.randomUUID();
        var opponent = UUID.randomUUID();
        var debate = new Debate(UUID.randomUUID(), "Proposition", "Description", new DebateFormat(1, 60), author);
        debate.addParticipant(DebateSide.FOR, author);
        debate.addParticipant(DebateSide.AGAINST, opponent);
        debate.setParticipantReady(author, true);
        debate.setParticipantReady(opponent, true);
        debate.pullDomainEvents();

        var message = debate.sendMessage(author, "Bonjour", debate.getActiveTurn().startedAt());
        var event = assertInstanceOf(MessageSent.class, debate.pullDomainEvents().getFirst());
        var template = mock(SimpMessagingTemplate.class);
        new StompEventPublisher(template, ignored -> {}).broadcast(event);

        Object expected = Map.of("type", "message_sent", "debateId", debate.getId(),
                "messageId", message.getId(), "createdAt", message.getCreatedAt(),
                "userId", author, "content", message.getContent());
        verify(template).convertAndSend("/topic/debates/" + debate.getId(), expected);
    }
}
