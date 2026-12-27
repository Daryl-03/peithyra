package com.peithyra.api.debate.adapters;

import com.peithyra.api.TestcontainersConfiguration;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import com.peithyra.api.debate.internal.domain.events.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.support.AbstractMessageChannel;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.junit.jupiter.api.Assertions.*;

@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class DebateBroadcastIntegrationTest {
    @Autowired private TransactionTemplate transactions;
    @Autowired private DebateEventPublisher events;
    @Autowired private ObjectMapper json;
    @Autowired @Qualifier("brokerChannel") private AbstractMessageChannel broker;

    @Test
    void onlyCommittedEventsReachTheBroker() {
        var id = UUID.randomUUID();
        var user = UUID.randomUUID();
        var start = Instant.parse("2026-01-01T10:00:00Z");
        var received = new CopyOnWriteArrayList<Message<?>>();
        var observer = new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                if (("/topic/debates/" + id).equals(SimpMessageHeaderAccessor.getDestination(message.getHeaders()))) {
                    received.add(message);
                }
                return message;
            }
        };
        broker.addInterceptor(observer);
        try {
            transactions.executeWithoutResult(tx -> {
                events.publish(new ParticipantReadyChanged(id, user, false));
                tx.setRollbackOnly();
            });
            assertTrue(received.isEmpty());
            transactions.executeWithoutResult(tx -> {
                events.publishAll(List.of(
                        new ParticipantsChanged(id, DebateStatus.WAITING_FOR_READY),
                        new ParticipantReadyChanged(id, user, true),
                        new DebateStatusChanged(id, DebateStatus.ONGOING, start),
                        new ActiveTurnChanged(id, 1, 1, start.plusSeconds(5), Instant.now().plusSeconds(120)),
                        new DebateStatusChanged(id, DebateStatus.DONE, start.plusSeconds(65))));
                assertTrue(received.isEmpty());
            });
            var payloads = received.stream().map(m -> json.readTree((byte[]) m.getPayload())).toList();
            assertEquals(List.of("participants_changed", "participant_ready_changed", "debate_status_changed",
                    "active_turn_changed", "debate_status_changed"),
                    payloads.stream().map(p -> p.get("type").asString()).toList());
            assertEquals("WAITING_FOR_READY", payloads.getFirst().get("newStatus").asString());
            assertTrue(payloads.get(1).get("isReady").asBoolean());
            assertEquals(start.toString(), payloads.get(2).get("changedAt").asString());
            assertEquals(start.plusSeconds(5).toString(), payloads.get(3).get("startedAt").asString());
            assertEquals("DONE", payloads.getLast().get("newStatus").asString());
        } finally {
            broker.removeInterceptor(observer);
        }
    }
}
