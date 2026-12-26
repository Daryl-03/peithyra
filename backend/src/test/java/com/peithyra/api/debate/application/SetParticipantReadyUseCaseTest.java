package com.peithyra.api.debate.application;

import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.port.in.SetParticipantReadyUseCase;
import com.peithyra.api.debate.support.InMemoryDebateRepository;
import com.peithyra.api.debate.internal.domain.*;
import com.peithyra.api.debate.internal.domain.exceptions.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class SetParticipantReadyUseCaseTest {
    private final InMemoryDebateRepository repository = new InMemoryDebateRepository();
    private final SetParticipantReadyUseCase useCase = new SetParticipantReadyUseCase(repository, event -> {});
    private final UUID userId = UUID.randomUUID();
    private final UUID opponentId = UUID.randomUUID();

    @Test
    void shouldSaveReadinessChangesInBothDirections() {
        Debate debate = givenDebate(DebateStatus.WAITING_FOR_READY);
        Participant opponent = debate.getParticipants().get(opponentId);
        useCase.execute(debate.getId(), userId, true);

        Debate ready = repository.findById(debate.getId()).orElseThrow();
        assertTrue(ready.getParticipants().get(userId).isReady());
        assertEquals(opponent, ready.getParticipants().get(opponentId));
        assertTrue(ready.getUpdatedAt().isAfter(Instant.EPOCH));
        assertEquals(DebateStatus.WAITING_FOR_READY, ready.getStatus());

        useCase.execute(debate.getId(), userId, false);

        Debate notReady = repository.findById(debate.getId()).orElseThrow();
        assertFalse(notReady.getParticipants().get(userId).isReady());
        assertEquals(opponent, notReady.getParticipants().get(opponentId));
        assertEquals(DebateStatus.WAITING_FOR_READY, notReady.getStatus());
    }

    @Test
    void shouldRejectMissingDebate() {
        UUID id = UUID.randomUUID();
        assertThrows(DebateNotFoundException.class, () -> useCase.execute(id, userId, true));
        assertTrue(repository.findById(id).isEmpty());
    }

    @Test
    void shouldRejectNonParticipant() {
        Debate debate = givenDebate(DebateStatus.WAITING_FOR_READY);
        UUID debateId = debate.getId();
        UUID nonParticipantId = UUID.randomUUID();
        assertThrows(ParticipantNotFoundException.class,
                () -> useCase.execute(debateId, nonParticipantId, true));
        assertStoredDebateUnchanged(debate);
    }

    @ParameterizedTest
    @EnumSource(value = DebateStatus.class, names = "WAITING_FOR_READY", mode = EnumSource.Mode.EXCLUDE)
    void shouldRejectOtherStatuses(DebateStatus status) {
        Debate debate = givenDebate(status);
        UUID debateId = debate.getId();
        assertThrows(DebateNotWaitingForReadyException.class,
                () -> useCase.execute(debateId, userId, true));
        assertStoredDebateUnchanged(debate);
    }

    private void assertStoredDebateUnchanged(Debate original) {
        Debate saved = repository.findById(original.getId()).orElseThrow();
        assertEquals(original.getParticipants(), saved.getParticipants());
        assertEquals(original.getStatus(), saved.getStatus());
        assertEquals(original.getUpdatedAt(), saved.getUpdatedAt());
    }

    private Debate givenDebate(DebateStatus status) {
        Debate debate = new Debate.ReconstructBuilder(UUID.randomUUID(), "Proposition", "", Instant.EPOCH, userId)
                .withStatus(status)
                .withParticipants(Map.of(
                        userId, new Participant(userId, Instant.EPOCH, DebateSide.FOR, false),
                        opponentId, new Participant(opponentId, Instant.EPOCH, DebateSide.AGAINST, false)))
                .withUpdatedAt(Instant.EPOCH)
                .withFormat(new DebateFormat(3, 60))
                .build();
        repository.save(debate);
        return debate;
    }
}
