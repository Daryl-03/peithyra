package com.peithyra.api.debate.domain;


import com.peithyra.api.debate.internal.domain.Debate;
import com.peithyra.api.debate.internal.domain.DebateFormat;
import com.peithyra.api.debate.internal.domain.DebateSide;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import com.peithyra.api.debate.internal.domain.Participant;
import com.peithyra.api.debate.internal.domain.exceptions.DebateCreatorCannotLeaveException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateCreatorRequiredException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotWaitingException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotWaitingForReadyException;
import com.peithyra.api.debate.internal.domain.exceptions.ParticipantNotFoundException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateSideFullException;
import com.peithyra.api.debate.internal.domain.exceptions.ParticipantAlreadyJoinedException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotJoinableException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

public class DebateTest {

    @Test
    void shouldBeWaitingForOpponentWhenCreated() {
        DebateFormat format = new DebateFormat(3, 60);
        Debate debate = new Debate(
                UUID.randomUUID(),
                "random prop",
                "",
                format,
                UUID.randomUUID()
        );

        assertAll(
                () -> assertEquals(DebateStatus.WAITING_FOR_OPPONENT, debate.getStatus()),
                () -> assertTrue(debate.getParticipants().isEmpty()),
                () -> assertNull(debate.getStartedAt()),
                () -> assertNotNull(debate.getCreatedAt())
        );
    }

    @Test
    void shouldPutDebateInWaitingForReadyWhenSecondParticipantJoins() {
        DebateFormat format = new DebateFormat(3, 60);
        Debate debate = new Debate(
                UUID.randomUUID(),
                "Naruto is the best manga",
                "",
                format,
                UUID.randomUUID()
        );

        debate.addParticipant(DebateSide.FOR, UUID.randomUUID());
        debate.addParticipant(DebateSide.AGAINST, UUID.randomUUID());

        assertAll(
                () -> assertEquals(DebateStatus.WAITING_FOR_READY, debate.getStatus()),
                () -> assertEquals(2, debate.getParticipants().size()),
                () -> assertNull(debate.getStartedAt()),
                () -> assertTrue(debate.getParticipants().stream().noneMatch(p -> p.isReady()))
        );
    }

    @Test
    void shouldNotAllowAddingParticipantWhenDebateIsNotWaitingForOpponent() {
        DebateFormat format = new DebateFormat(3, 60);
        Debate debate = new Debate(
                UUID.randomUUID(),
                "Training AI on copyrighted data is copyright infringement.",
                "",
                format,
                UUID.randomUUID()
        );

        debate.addParticipant(DebateSide.FOR, UUID.randomUUID());
        debate.addParticipant(DebateSide.AGAINST, UUID.randomUUID());

        var randomUserId = UUID.randomUUID();
        assertThrows(DebateNotJoinableException.class, () -> debate.addParticipant(DebateSide.FOR, randomUserId));
    }

    @Test
    void shouldRejectParticipantWhenSideIsAlreadyTaken() {
        DebateFormat format = new DebateFormat(3, 60);
        Debate debate = new Debate(
                UUID.randomUUID(),
                "Training AI on copyrighted data is copyright infringement.",
                "A debate about copyright and artificial intelligence.",
                format,
                UUID.randomUUID()
        );

        debate.addParticipant(DebateSide.FOR, UUID.randomUUID());

        UUID userId = UUID.randomUUID();
        assertThrows(
                DebateSideFullException.class,
                () -> debate.addParticipant(DebateSide.FOR, userId)
        );

        assertAll(
                () -> assertEquals(1, debate.getParticipants().size()),
                () -> assertEquals(
                        DebateStatus.WAITING_FOR_OPPONENT,
                        debate.getStatus()
                )
        );
    }

    @Test
    void shouldNotAllowSameParticipantTwice() {
        UUID userId = UUID.randomUUID();
        DebateFormat format = new DebateFormat(3, 60);
        Debate debate = new Debate(
                UUID.randomUUID(),
                "Training AI on copyrighted data is copyright infringement.",
                "A debate about copyright and artificial intelligence.",
                format,
                UUID.randomUUID()
        );

        debate.addParticipant(DebateSide.FOR, userId);

        assertThrows(
                ParticipantAlreadyJoinedException.class,
                () -> debate.addParticipant(DebateSide.AGAINST, userId)
        );
    }
    @Test
    void shouldMarkOnlyRequestedParticipantReadyAndPreserveTheirDetails() {
        Debate debate = debateAwaitingConfirmation(DebateStatus.WAITING_FOR_READY);
        var original = debate.getParticipants().getLast();
        var other = debate.getParticipants().getFirst();

        debate.setParticipantReady(original.userId(), true);

        var ready = debate.getParticipants().getLast();
        assertAll(
                () -> assertTrue(ready.isReady()),
                () -> assertEquals(original.userId(), ready.userId()),
                () -> assertEquals(original.side(), ready.side()),
                () -> assertEquals(original.joinedAt(), ready.joinedAt()),
                () -> assertEquals(other, debate.getParticipants().getFirst()),
                () -> assertTrue(debate.getUpdatedAt().isAfter(Instant.EPOCH)),
                () -> assertEquals(DebateStatus.WAITING_FOR_READY, debate.getStatus()),
                () -> assertNull(debate.getStartedAt())
        );
    }

    @Test
    void shouldLeaveStateUnchangedWhenParticipantConfirmsTwice() {
        Debate debate = debateAwaitingConfirmation(DebateStatus.WAITING_FOR_READY);
        UUID userId = debate.getParticipants().getFirst().userId();
        debate.setParticipantReady(userId, true);
        var participants = List.copyOf(debate.getParticipants());
        var updatedAt = debate.getUpdatedAt();

        debate.setParticipantReady(userId, true);

        assertEquals(participants, debate.getParticipants());
        assertEquals(updatedAt, debate.getUpdatedAt());
    }

    @Test
    void shouldRejectReadinessFromNonParticipantWithoutChangingState() {
        Debate debate = debateAwaitingConfirmation(DebateStatus.WAITING_FOR_READY);
        var participants = List.copyOf(debate.getParticipants());

        UUID nonParticipantId = UUID.randomUUID();
        assertThrows(ParticipantNotFoundException.class, () -> debate.setParticipantReady(nonParticipantId, true));

        assertEquals(participants, debate.getParticipants());
        assertEquals(Instant.EPOCH, debate.getUpdatedAt());
    }

    @ParameterizedTest
    @EnumSource(value = DebateStatus.class, names = "WAITING_FOR_READY", mode = EnumSource.Mode.EXCLUDE)
    void shouldRejectReadinessOutsideConfirmationPhase(DebateStatus status) {
        Debate debate = debateAwaitingConfirmation(status);
        var participants = List.copyOf(debate.getParticipants());

        UUID userId = participants.getFirst().userId();
        assertThrows(DebateNotWaitingForReadyException.class,
                () -> debate.setParticipantReady(userId, true));

        assertEquals(participants, debate.getParticipants());
        assertEquals(status, debate.getStatus());
        assertEquals(Instant.EPOCH, debate.getUpdatedAt());
    }

    @Test
    void shouldAutomaticallyStartWhenBothParticipantsAreReady() {
        Debate debate = debateAwaitingConfirmation(DebateStatus.WAITING_FOR_READY);
        for (var participant : List.copyOf(debate.getParticipants())) {
            debate.setParticipantReady(participant.userId(), true);
        }

        assertTrue(debate.getParticipants().stream().allMatch(Participant::isReady));
        assertEquals(DebateStatus.ONGOING, debate.getStatus());
        assertNotNull(debate.getStartedAt());
    }

    @ParameterizedTest
    @EnumSource(value = DebateStatus.class, names = {"WAITING_FOR_OPPONENT", "WAITING_FOR_READY"})
    void shouldCancelWithoutRemovingParticipants(DebateStatus status) {
        Debate debate = debateAwaitingConfirmation(status);
        var participants = List.copyOf(debate.getParticipants());

        debate.cancel(debate.getCreatorId());

        assertEquals(DebateStatus.CANCELED, debate.getStatus());
        assertEquals(participants, debate.getParticipants());
        assertTrue(debate.getUpdatedAt().isAfter(Instant.EPOCH));
        assertNull(debate.getStartedAt());
    }

    @Test
    void shouldRejectCancellationByOpponentOrOutsider() {
        Debate debate = debateAwaitingConfirmation(DebateStatus.WAITING_FOR_READY);
        var participants = List.copyOf(debate.getParticipants());

        UUID opponentId = participants.getLast().userId();
        UUID outsiderId = UUID.randomUUID();
        assertThrows(DebateCreatorRequiredException.class, () -> debate.cancel(opponentId));
        assertThrows(ParticipantNotFoundException.class, () -> debate.cancel(outsiderId));

        assertEquals(DebateStatus.WAITING_FOR_READY, debate.getStatus());
        assertEquals(participants, debate.getParticipants());
        assertEquals(Instant.EPOCH, debate.getUpdatedAt());
    }

    @Test
    void shouldRemoveOpponentResetReadinessAndAllowReplacement() {
        Debate debate = debateAwaitingConfirmation(DebateStatus.WAITING_FOR_READY);
        var creator = debate.getParticipants().getFirst();
        var opponent = debate.getParticipants().getLast();
        debate.setParticipantReady(creator.userId(), true);

        debate.removeParticipant(opponent.userId());

        assertEquals(List.of(creator), debate.getParticipants());
        assertEquals(DebateStatus.WAITING_FOR_OPPONENT, debate.getStatus());
        assertTrue(debate.getUpdatedAt().isAfter(Instant.EPOCH));
        UUID replacementId = UUID.randomUUID();
        debate.addParticipant(opponent.side(), replacementId);
        assertEquals(DebateStatus.WAITING_FOR_READY, debate.getStatus());
        assertEquals(replacementId, debate.getParticipants().getLast().userId());
        assertTrue(debate.getParticipants().stream().noneMatch(Participant::isReady));
    }

    @Test
    void shouldRejectRemovingCreatorOrOutsider() {
        Debate debate = debateAwaitingConfirmation(DebateStatus.WAITING_FOR_READY);
        var participants = List.copyOf(debate.getParticipants());

        UUID creatorId = debate.getCreatorId();
        UUID outsiderId = UUID.randomUUID();
        assertThrows(DebateCreatorCannotLeaveException.class, () -> debate.removeParticipant(creatorId));
        assertThrows(ParticipantNotFoundException.class, () -> debate.removeParticipant(outsiderId));

        assertEquals(participants, debate.getParticipants());
        assertEquals(DebateStatus.WAITING_FOR_READY, debate.getStatus());
        assertEquals(Instant.EPOCH, debate.getUpdatedAt());
    }

    @ParameterizedTest
    @EnumSource(value = DebateStatus.class, names = {"ONGOING", "DONE", "CANCELED"})
    void shouldRejectCancellationAndRemovalOutsideWaitingPhase(DebateStatus status) {
        Debate debate = debateAwaitingConfirmation(status);
        var participants = List.copyOf(debate.getParticipants());

        UUID creatorId = debate.getCreatorId();
        UUID opponentId = participants.getLast().userId();
        assertThrows(DebateNotWaitingException.class, () -> debate.cancel(creatorId));
        assertThrows(DebateNotWaitingException.class, () -> debate.removeParticipant(opponentId));

        assertEquals(status, debate.getStatus());
        assertEquals(participants, debate.getParticipants());
        assertEquals(Instant.EPOCH, debate.getUpdatedAt());
    }

    @ParameterizedTest
    @EnumSource(DebateSide.class)
    void shouldAllowTeammatesUntilSideCapacityAndWaitForBothTeams(DebateSide side) {
        UUID creatorId = UUID.randomUUID();
        Debate debate = new Debate(UUID.randomUUID(), "Team debate", "", new DebateFormat(3, 60, 2), creatorId);
        debate.addParticipant(side, creatorId);
        debate.addParticipant(side, UUID.randomUUID());
        assertEquals(DebateStatus.WAITING_FOR_OPPONENT, debate.getStatus());

        UUID userId = UUID.randomUUID();
        assertThrows(DebateSideFullException.class, () -> debate.addParticipant(side, userId));
        assertEquals(2, debate.getParticipants().size());

        DebateSide other = side == DebateSide.FOR ? DebateSide.AGAINST : DebateSide.FOR;
        debate.addParticipant(other, UUID.randomUUID());
        assertEquals(DebateStatus.WAITING_FOR_OPPONENT, debate.getStatus());
        debate.addParticipant(other, UUID.randomUUID());
        assertEquals(DebateStatus.WAITING_FOR_READY, debate.getStatus());
        assertNull(debate.getStartedAt());
    }

    private Debate debateAwaitingConfirmation(DebateStatus status) {
        UUID creatorId = UUID.randomUUID();
        var creator = new Participant(creatorId, Instant.EPOCH, DebateSide.FOR);
        var opponent = new Participant(UUID.randomUUID(), Instant.EPOCH, DebateSide.AGAINST);
        return new Debate.ReconstructBuilder(UUID.randomUUID(), "A proposition", "", Instant.EPOCH, creatorId)
                .withStatus(status)
                .withParticipants(status == DebateStatus.WAITING_FOR_OPPONENT
                        ? List.of(creator) : List.of(creator, opponent))
                .withUpdatedAt(Instant.EPOCH)
                .withFormat(new DebateFormat(3, 60))
                .build();
    }
}
