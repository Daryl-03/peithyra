package com.peithyra.api.debate.domain;

import com.peithyra.api.debate.internal.domain.*;
import com.peithyra.api.debate.internal.domain.events.*;
import com.peithyra.api.debate.internal.domain.exceptions.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class LiveDebateTest {
    private final UUID id = UUID.randomUUID();
    private final UUID first = UUID.randomUUID();
    private final UUID second = UUID.randomUUID();
    private final Debate debate = new Debate(id, "Proposition", "Description", new DebateFormat(2, 60), first);
    private Instant start;

    @BeforeEach
    void startDebate() {
        debate.addParticipant(DebateSide.FOR, first);
        debate.addParticipant(DebateSide.AGAINST, second);
        debate.setParticipantReady(first, true);
        debate.setParticipantReady(second, true);
        start = debate.getActiveTurn().startedAt();
    }

    @Test
    void announcesCountdownAndFullFirstSlot() {
        assertEquals(debate.getStartedAt().plusSeconds(5), start);
        var events = debate.pullDomainEvents();
        assertEquals(new DebateStatusChanged(id, DebateStatus.ONGOING, debate.getStartedAt()),
                events.get(events.size() - 2));
        assertEquals(new ActiveTurnChanged(id, 1, 1, start, start.plusMillis(60500)), events.getLast());
    }

    @Test
    void allowsMultipleMessagesOnlyFromTheActiveSpeaker() {
        debate.pullDomainEvents();
        var beforeStart = start.minusNanos(1);
        var nonParticipant = UUID.randomUUID();
        var oversizedContent = "x".repeat(501);
        assertThrows(TurnNotActiveException.class, () -> debate.sendMessage(first, "early", beforeStart));
        assertThrows(ParticipantNotFoundException.class, () -> debate.sendMessage(nonParticipant, "x", start));
        assertThrows(NotParticipantTurnException.class, () -> debate.sendMessage(second, "x", start));
        assertThrows(InvalidMessageContentException.class, () -> debate.sendMessage(first, " ", start));
        assertThrows(InvalidMessageContentException.class, () -> debate.sendMessage(first, oversizedContent, start));
        assertTrue(debate.pullDomainEvents().isEmpty());
        debate.sendMessage(first, "one", start);
        debate.sendMessage(first, "two", start.plusSeconds(60).minusNanos(1));
        assertEquals(2, debate.pullDomainEvents().size());
        assertEquals(new ActiveTurn(id, 1, 1, start), debate.getActiveTurn());
    }

    @Test
    void draftAtDeadlineHandsOverOnceAndStartsAFullSlot() {
        debate.pullDomainEvents();
        var deadline = start.plusSeconds(60);
        assertThrows(TurnNotActiveException.class, () -> debate.endTurn(first, 1, 1, deadline));
        assertThrows(InvalidMessageContentException.class, () -> debate.sendMessage(first, "", deadline));
        var message = debate.sendMessage(first, "draft", deadline);
        assertEquals(List.of(new MessageSent(id, message.getId(), first, "draft", deadline),
                new ActiveTurnChanged(id, 1, 2, deadline, deadline.plusMillis(60500))), debate.pullDomainEvents());
        assertThrows(NotParticipantTurnException.class, () -> debate.sendMessage(first, "late", deadline));
        assertEquals(TurnExpirationResult.IGNORED, debate.expireTurn(1, 1, deadline.plusMillis(500)));
        assertEquals(new ActiveTurn(id, 1, 2, deadline), debate.getActiveTurn());
    }

    @Test
    void expirationWinsAtExactGraceBoundary() {
        var expiry = start.plusMillis(60500);
        assertEquals(TurnExpirationResult.TOO_EARLY, debate.expireTurn(1, 1, expiry.minusNanos(1)));
        assertThrows(TurnNotActiveException.class, () -> debate.sendMessage(first, "late", expiry));
        assertEquals(TurnExpirationResult.IGNORED, debate.expireTurn(2, 1, expiry));
        assertEquals(TurnExpirationResult.EXPIRED, debate.expireTurn(1, 1, expiry));
        assertEquals(TurnExpirationResult.IGNORED, debate.expireTurn(1, 1, expiry));
        assertEquals(new ActiveTurn(id, 1, 2, expiry), debate.getActiveTurn());
    }

    @Test
    void earlyHandoverRejectsStaleCommandsAndFinalDraftEndsDebate() {
        var beforeStart = start.minusSeconds(1);
        assertThrows(TurnNotActiveException.class, () -> debate.endTurn(first, 1, 1, beforeStart));
        assertThrows(NotParticipantTurnException.class, () -> debate.endTurn(second, 1, 1, start));
        assertTrue(debate.endTurn(first, 1, 1, start.plusSeconds(1)));
        assertFalse(debate.endTurn(first, 1, 1, start.plusSeconds(2)));
        assertTrue(debate.endTurn(second, 1, 2, start.plusSeconds(3)));
        assertEquals(new ActiveTurn(id, 2, 1, start.plusSeconds(3)), debate.getActiveTurn());
        assertFalse(debate.endTurn(first, 1, 1, start.plusSeconds(4)));
        assertTrue(debate.endTurn(first, 2, 1, start.plusSeconds(5)));
        debate.pullDomainEvents();

        var end = start.plusMillis(65500).minusNanos(1);
        debate.sendMessage(second, "last draft", end);
        assertEquals(DebateStatus.DONE, debate.getStatus());
        assertEquals(end, debate.getEndedAt());
        assertNull(debate.getActiveTurn());
        var events = debate.pullDomainEvents();
        assertInstanceOf(MessageSent.class, events.getFirst());
        assertEquals(new DebateStatusChanged(id, DebateStatus.DONE, end), events.getLast());
        assertFalse(debate.endTurn(second, 2, 2, end));
        assertEquals(TurnExpirationResult.IGNORED, debate.expireTurn(2, 2, end.plusSeconds(1)));
        assertThrows(DebateNotOngoingException.class, () -> debate.sendMessage(second, "again", end));
        assertTrue(debate.pullDomainEvents().isEmpty());
    }
}
