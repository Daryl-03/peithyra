package com.peithyra.api.debate.application;

import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.port.in.*;
import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import com.peithyra.api.debate.internal.domain.*;
import com.peithyra.api.debate.internal.domain.events.*;
import com.peithyra.api.debate.support.InMemoryDebateRepository;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class LiveCommandsTest {
    private final UUID id = UUID.randomUUID();
    private final UUID author = UUID.randomUUID();
    private final UUID opponent = UUID.randomUUID();
    private final InMemoryDebateRepository debates = new InMemoryDebateRepository();
    private final MessageRepository messages = mock(MessageRepository.class);
    private final List<DebateEvent> events = new ArrayList<>();
    private final SendMessageUseCase send = new SendMessageUseCase(debates, messages, events::add);
    private final EndTurnUseCase end = new EndTurnUseCase(debates, events::add);
    private final ExpireTurnUseCase expire = new ExpireTurnUseCase(debates, events::add);

    private void givenSlot(int intervention, Instant start) {
        debates.save(new Debate.ReconstructBuilder(id, "Test", "", Instant.EPOCH, author)
                .withStatus(DebateStatus.ONGOING).withUpdatedAt(start).withStartedAt(start)
                .withParticipants(Map.of(author, new Participant(author, start, DebateSide.FOR, true),
                        opponent, new Participant(opponent, start, DebateSide.AGAINST, true)))
                .withFormat(new DebateFormat(1, 60))
                .withActiveTurn(new ActiveTurn(id, 1, intervention, start)).build());
    }

    @Test
    void sendsAndHandsOverOnlyOnce() {
        givenSlot(1, Instant.now().minusSeconds(1));
        send.execute("hello", author, id);
        var sent = assertInstanceOf(MessageSent.class, events.getFirst());
        verify(messages).save(argThat(m -> m.getId().equals(sent.messageId()) && m.getContent().equals("hello")));
        end.execute(id, author, 1, 1);
        end.execute(id, author, 1, 1);
        assertEquals(2, events.size());
        var next = assertInstanceOf(ActiveTurnChanged.class, events.getLast());
        assertEquals(2, next.interventionNumber());
        assertEquals(2, debates.findById(id).orElseThrow().getActiveTurn().interventionNumber());
    }

    @Test
    void returnsEarlyWithoutPublishingAndIgnoresStaleSlots() {
        givenSlot(1, Instant.now());
        assertEquals(TurnExpirationResult.TOO_EARLY, expire.execute(id, 1, 1));
        assertEquals(TurnExpirationResult.IGNORED, expire.execute(id, 1, 2));
        assertTrue(events.isEmpty());
    }

    @Test
    void expiresLastSlotAndIgnoresDuplicateAlarm() {
        givenSlot(2, Instant.EPOCH);
        assertEquals(TurnExpirationResult.EXPIRED, expire.execute(id, 1, 2));
        assertEquals(TurnExpirationResult.IGNORED, expire.execute(id, 1, 2));
        var saved = debates.findById(id).orElseThrow();
        assertNull(saved.getActiveTurn());
        assertEquals(DebateStatus.DONE, saved.getStatus());
        assertEquals(List.of(new DebateStatusChanged(id, DebateStatus.DONE, saved.getEndedAt())), events);
    }

    @Test
    void rejectsMissingDebatesWithoutPublishing() {
        assertThrows(DebateNotFoundException.class, () -> send.execute("hello", author, id));
        assertThrows(DebateNotFoundException.class, () -> end.execute(id, author, 1, 1));
        assertThrows(DebateNotFoundException.class, () -> expire.execute(id, 1, 1));
        verifyNoInteractions(messages);
        assertTrue(events.isEmpty());
    }
}
