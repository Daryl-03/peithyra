package com.peithyra.api.debate.application;

import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.port.in.LeaveDebateUseCase;
import com.peithyra.api.debate.internal.domain.*;
import com.peithyra.api.debate.internal.domain.events.*;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotWaitingException;
import com.peithyra.api.debate.internal.domain.exceptions.ParticipantNotFoundException;
import com.peithyra.api.debate.support.InMemoryDebateRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class LeaveDebateUseCaseTest {
    private final InMemoryDebateRepository repository = new InMemoryDebateRepository();
    private final List<DebateEvent> events = new ArrayList<>();
    private final LeaveDebateUseCase useCase = new LeaveDebateUseCase(repository, events::add);
    private final UUID creatorId = UUID.randomUUID();
    private final UUID opponentId = UUID.randomUUID();

    @ParameterizedTest
    @EnumSource(value = DebateStatus.class, names = {"WAITING_FOR_OPPONENT", "WAITING_FOR_READY"})
    void shouldSaveCancellationWhenCreatorLeaves(DebateStatus status) {
        Debate debate = saveDebate(status);
        var participants = Map.copyOf(debate.getParticipants());

        useCase.execute(debate.getId(), creatorId);

        Debate saved = repository.findById(debate.getId()).orElseThrow();
        assertEquals(DebateStatus.CANCELED, saved.getStatus());
        assertEquals(List.of(new DebateStatusChanged(saved.getId(), DebateStatus.CANCELED, saved.getUpdatedAt())), events);
        assertEquals(participants, saved.getParticipants());
        assertEquals(creatorId, saved.getCreatorId());
    }

    @Test
    void shouldSaveOpponentDepartureAndResetCreatorReadiness() {
        Debate debate = saveDebate(DebateStatus.WAITING_FOR_READY);

        useCase.execute(debate.getId(), opponentId);

        Debate saved = repository.findById(debate.getId()).orElseThrow();
        assertEquals(DebateStatus.WAITING_FOR_OPPONENT, saved.getStatus());
        assertEquals(List.of(new ParticipantsChanged(saved.getId(), DebateStatus.WAITING_FOR_OPPONENT)), events);
        assertEquals(1, saved.getParticipants().size());
        assertEquals(creatorId, saved.getParticipants().get(creatorId).userId());
        assertFalse(saved.getParticipants().get(creatorId).isReady());
        assertNull(saved.getStartedAt());
    }

    @Test
    void shouldRejectMissingDebate() {
        UUID debateId = UUID.randomUUID();
        assertThrows(DebateNotFoundException.class,
                () -> useCase.execute(debateId, creatorId));
    }

    @Test
    void shouldRejectNonParticipantWithoutChangingStoredDebate() {
        Debate debate = saveDebate(DebateStatus.WAITING_FOR_READY);
        UUID debateId = debate.getId();
        UUID nonParticipantId = UUID.randomUUID();
        assertThrows(ParticipantNotFoundException.class,
                () -> useCase.execute(debateId, nonParticipantId));
        assertUnchanged(debate);
    }

    @ParameterizedTest
    @EnumSource(value = DebateStatus.class, names = {"ONGOING", "DONE", "CANCELED"})
    void shouldRejectBothParticipantsOutsideWaitingPhase(DebateStatus status) {
        Debate debate = saveDebate(status);
        UUID debateId = debate.getId();
        assertThrows(DebateNotWaitingException.class, () -> useCase.execute(debateId, creatorId));
        assertThrows(DebateNotWaitingException.class, () -> useCase.execute(debateId, opponentId));
        assertUnchanged(debate);
    }

    private void assertUnchanged(Debate original) {
        Debate saved = repository.findById(original.getId()).orElseThrow();
        assertEquals(original.getStatus(), saved.getStatus());
        assertEquals(original.getParticipants(), saved.getParticipants());
        assertEquals(original.getUpdatedAt(), saved.getUpdatedAt());
    }

    private Debate saveDebate(DebateStatus status) {
        var creator = new Participant(creatorId, Instant.EPOCH, DebateSide.AGAINST,
                status != DebateStatus.WAITING_FOR_OPPONENT);
        var opponent = new Participant(opponentId, Instant.EPOCH, DebateSide.FOR, true);
        Debate debate = new Debate.ReconstructBuilder(UUID.randomUUID(), "A proposition", "", Instant.EPOCH, creatorId)
                .withStatus(status)
                .withParticipants(status == DebateStatus.WAITING_FOR_OPPONENT
                        ? Map.of(creatorId, creator)
                        : Map.of(creatorId, creator, opponentId, opponent))
                .withUpdatedAt(Instant.EPOCH)
                .withFormat(new DebateFormat(3, 60))
                .build();
        repository.save(debate);
        return debate;
    }
}
