package com.peithyra.api.debate.internal.domain;

import com.peithyra.api.debate.internal.domain.events.ActiveTurnChanged;
import com.peithyra.api.debate.internal.domain.events.DebateEvent;
import com.peithyra.api.debate.internal.domain.events.DebateStatusChanged;
import com.peithyra.api.debate.internal.domain.events.MessageSent;
import com.peithyra.api.debate.internal.domain.events.ParticipantReadyChanged;
import com.peithyra.api.debate.internal.domain.events.ParticipantsChanged;
import com.peithyra.api.debate.internal.domain.exceptions.DebateCreatorCannotLeaveException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateCreatorRequiredException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotJoinableException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotOngoingException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotWaitingException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotWaitingForReadyException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateSideFullException;
import com.peithyra.api.debate.internal.domain.exceptions.NotParticipantTurnException;
import com.peithyra.api.debate.internal.domain.exceptions.ParticipantAlreadyJoinedException;
import com.peithyra.api.debate.internal.domain.exceptions.ParticipantNotFoundException;
import com.peithyra.api.debate.internal.domain.exceptions.TurnNotActiveException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

public class Debate {

    private final UUID id;
    private final String proposition;
    private final String description;
    private DebateStatus status;
    private final UUID creatorId;
    private final Instant createdAt;
    private Instant updatedAt;
    private Instant startedAt;
    private Instant endedAt;
    private DebateFormat format;
    private final Map<UUID, Participant> participants = new LinkedHashMap<>();
    private ActiveTurn activeTurn;
    private final List<DebateEvent> domainEvents = new ArrayList<>();

    private static final int SECONDS_BEFORE_FIRST_TURN = 5;
    private static final int GRACE_PERIOD_MILLI_SECONDS = 500;

    public Debate(UUID id, String proposition, String description, DebateFormat format, UUID creatorId) {
        this.id = id;
        this.proposition = proposition;
        this.description = description;
        this.format = format;
        this.creatorId = creatorId;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
        this.endedAt = null;
        this.status = DebateStatus.WAITING_FOR_OPPONENT;
        this.activeTurn = null;
    }

    private Debate(UUID id, String proposition, String description, Instant createdAt, UUID creatorId) {
        this.id = id;
        this.proposition = proposition;
        this.description = description;
        this.createdAt = createdAt;
        this.updatedAt = Instant.now();
        this.endedAt = null;
        this.status = DebateStatus.WAITING_FOR_OPPONENT;
        this.activeTurn = null;
        this.creatorId = creatorId;
    }

    public void addParticipant(DebateSide side, UUID userId) {
        Objects.requireNonNull(side, "side is required");
        if (status != DebateStatus.WAITING_FOR_OPPONENT) {
            throw new DebateNotJoinableException("Debate is not available for joining");
        }

        if (participants.containsKey(userId)) {
            throw new ParticipantAlreadyJoinedException("User is already a participant in this debate.");
        }

        if (isSideFull(side)) {
            throw new DebateSideFullException("Debate side is full.");
        }

        participants.put(userId, new Participant(userId, Instant.now(), side));

        refreshWaitingStatus();
        this.updatedAt = Instant.now();
    }

    public void cancel(UUID userId) {
        requireWaitingDebate();
        requireParticipant(userId);
        if (!creatorId.equals(userId)) {
            throw new DebateCreatorRequiredException("Only the creator can cancel this debate.");
        }

        status = DebateStatus.CANCELED;
        updatedAt = Instant.now();
        domainEvents.add(new DebateStatusChanged(id, status, updatedAt));
    }

    public void removeParticipant(UUID userId) {
        requireWaitingDebate();
        requireParticipant(userId);
        if (creatorId.equals(userId)) {
            throw new DebateCreatorCannotLeaveException("The creator must cancel the debate instead of leaving.");
        }

        participants.remove(userId);
        participants.replaceAll((participantId, participant) -> new Participant(
                participantId, participant.joinedAt(), participant.side(), false
        ));
        refreshWaitingStatus();
        updatedAt = Instant.now();
    }

    private void requireWaitingDebate() {
        if (status != DebateStatus.WAITING_FOR_OPPONENT && status != DebateStatus.WAITING_FOR_READY) {
            throw new DebateNotWaitingException("Participants can only leave or cancel a debate before it starts.");
        }
    }

    private Participant requireParticipant(UUID userId) {
        Participant participant = participants.get(userId);
        if (participant == null) {
            throw new ParticipantNotFoundException("User is not a participant in this debate.");
        }
        return participant;
    }

    public List<DebateEvent> pullDomainEvents() {
        var events = List.copyOf(domainEvents);
        domainEvents.clear();
        return events;
    }

    public void setParticipantReady(UUID userId, boolean ready) {
        if (status != DebateStatus.WAITING_FOR_READY) {
            throw new DebateNotWaitingForReadyException(
                    "Debate is not waiting for participants to be ready.");
        }
        Participant participant = requireParticipant(userId);
        if (participant.isReady() == ready) {
            return;
        }
        participants.put(userId, new Participant(userId, participant.joinedAt(), participant.side(), ready));
        domainEvents.add(new ParticipantReadyChanged(id, userId, ready));

        if (participants.values().stream().allMatch(Participant::isReady)) {
            startDebate();
        }

        updatedAt = Instant.now();
    }

    private void startDebate() {
        if (this.status != DebateStatus.WAITING_FOR_READY) {
            throw new IllegalStateException("Debate cannot be started unless it is waiting for ready.");
        }

        boolean allReady = participants.values().stream().allMatch(Participant::isReady);

        if (!allReady) {
            throw new IllegalStateException("Cannot start debate until all participants are ready.");
        }

        this.status = DebateStatus.ONGOING;
        var instantNow = Instant.now();
        this.activeTurn = new ActiveTurn(this.id, 1, 1, instantNow.plusSeconds(SECONDS_BEFORE_FIRST_TURN));
        this.startedAt = instantNow;
        domainEvents.add(new DebateStatusChanged(id, status, startedAt));
        domainEvents.add(ActiveTurnChanged.from(activeTurn, turnExpiresAt()));
    }

    private void requireOngoingDebate() {
        if (status != DebateStatus.ONGOING) {
            throw new DebateNotOngoingException("The debate is not ongoing.");
        }
    }

    private void requireActiveSpeaker(Participant participant, Instant now, Instant cutoff) {
        if (!activeTurn.isParticipantTurn(participant.side())) {
            throw new NotParticipantTurnException("It is not this participant's turn.");
        }
        if (now.isBefore(activeTurn.startedAt()) || !now.isBefore(cutoff)) {
            throw new TurnNotActiveException("The intervention has not started or has already expired.");
        }
    }

    public Message sendMessage(UUID userId, String content, Instant now) {
        requireOngoingDebate();
        Participant participant = requireParticipant(userId);
        Instant deadline = turnDeadline();
        requireActiveSpeaker(participant, now, turnExpiresAt());

        Message message = new Message(content, userId, this.id, now);
        domainEvents.add(new MessageSent(id, message.getId(), userId, message.getContent(), message.getCreatedAt()));
        if (!now.isBefore(deadline)) {
            advanceTurn(now);
        } else {
            updatedAt = now;
        }
        return message;
    }

    private Instant turnDeadline() {
        return activeTurn.startedAt().plusSeconds(format.turnTimeLimitSeconds());
    }

    private Instant turnExpiresAt() {
        return turnDeadline().plusMillis(GRACE_PERIOD_MILLI_SECONDS);
    }

    private void advanceTurn(Instant now) {
        activeTurn = activeTurn.nextTurn(2, format.numberOfTurns(), now);
        if (activeTurn == null) {
            status = DebateStatus.DONE;
            endedAt = now;
            domainEvents.add(new DebateStatusChanged(id, status, endedAt));
        } else {
            domainEvents.add(ActiveTurnChanged.from(activeTurn, turnExpiresAt()));
        }
        updatedAt = now;
    }

    private boolean matchesActiveTurn(int expectedTurnNumber, int expectedInterventionNumber) {
        return activeTurn != null
                && activeTurn.turnNumber() == expectedTurnNumber
                && activeTurn.interventionNumber() == expectedInterventionNumber;
    }

    public TurnExpirationResult expireTurn(int expectedTurnNumber, int expectedInterventionNumber, Instant now) {
        if (status != DebateStatus.ONGOING || !matchesActiveTurn(expectedTurnNumber, expectedInterventionNumber)) {
            return TurnExpirationResult.IGNORED;
        }
        if (now.isBefore(turnExpiresAt())) {
            return TurnExpirationResult.TOO_EARLY;
        }
        advanceTurn(now);
        return TurnExpirationResult.EXPIRED;
    }

    public boolean endTurn(
            UUID userId,
            int expectedTurnNumber,
            int expectedInterventionNumber,
            Instant now
    ) {
        Participant participant = requireParticipant(userId);
        if (status == DebateStatus.DONE) {
            return false;
        }
        requireOngoingDebate();
        if (!matchesActiveTurn(expectedTurnNumber, expectedInterventionNumber)) {
            return false;
        }
        Instant deadline = turnDeadline();
        requireActiveSpeaker(participant, now, deadline);
        advanceTurn(now);
        return true;
    }

    private boolean isFull() {
        return this.participants.size() >= format.participantsPerSide() * 2;
    }

    private boolean isSideFull(DebateSide side) {
        return participants.values().stream().filter(p -> p.side() == side).count() >= format.participantsPerSide();
    }

    private void refreshWaitingStatus() {
        status = isFull() ? DebateStatus.WAITING_FOR_READY : DebateStatus.WAITING_FOR_OPPONENT;
        domainEvents.add(new ParticipantsChanged(id, status));
    }

    public Map<UUID, Participant> getParticipants() {
        return Collections.unmodifiableMap(participants);
    }

    public UUID getId() {
        return id;
    }

    public String getProposition() {
        return proposition;
    }

    public String getDescription() {
        return description;
    }

    public DebateStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getEndedAt() {
        return endedAt;
    }

    public DebateFormat getFormat() {
        return format;
    }

    public UUID getCreatorId() {
        return creatorId;
    }

    public ActiveTurn getActiveTurn() {
        return activeTurn;
    }

    public static class ReconstructBuilder {
        private final UUID id;
        private final String proposition;
        private final String description;
        private final Instant createdAt;
        private final UUID creatorId;
        private DebateStatus status;
        private Map<UUID, Participant> participants;
        private Instant startedAt;
        private Instant endedAt;
        private Instant updatedAt;
        private DebateFormat format;
        private ActiveTurn activeTurn;

        public ReconstructBuilder(UUID id, String proposition, String description, Instant createdAt, UUID creatorId) {
            this.id = id;
            this.proposition = proposition;
            this.description = description;
            this.createdAt = createdAt;
            this.creatorId = creatorId;
        }

        public ReconstructBuilder withStatus(DebateStatus status) {
            this.status = status;
            return this;
        }

        public ReconstructBuilder withParticipants(Map<UUID, Participant> participants) {
            this.participants = Map.copyOf(participants);
            return this;
        }

        public ReconstructBuilder withStartedAt(Instant startedAt) {
            this.startedAt = startedAt;
            return this;
        }

        public ReconstructBuilder withEndedAt(Instant endedAt) {
            this.endedAt = endedAt;
            return this;
        }

        public ReconstructBuilder withUpdatedAt(Instant updatedAt) {
            this.updatedAt = updatedAt;
            return this;
        }

        public ReconstructBuilder withFormat(DebateFormat format) {
            this.format = format;
            return this;
        }

        public ReconstructBuilder withActiveTurn(ActiveTurn activeTurn) {
            this.activeTurn = activeTurn;
            return this;
        }

        public Debate build() {
            Objects.requireNonNull(id, "id is required for reconstruction");
            Objects.requireNonNull(proposition, "proposition is required for reconstruction");
            Objects.requireNonNull(createdAt, "createdAt is required for reconstruction");
            Objects.requireNonNull(status, "status is required for reconstruction");
            Objects.requireNonNull(participants, "participants is required for reconstruction");
            Objects.requireNonNull(updatedAt, "updatedAt is required for reconstruction");
            Objects.requireNonNull(format, "format is required for reconstruction");

            Debate debate = new Debate(id, proposition, description, createdAt, creatorId);
            debate.status = this.status;
            participants.forEach((userId, participant) -> {
                if (!userId.equals(participant.userId())) {
                    throw new IllegalArgumentException("Participant key does not match userId: " + userId);
                }
                debate.participants.put(userId, participant);
            });
            debate.startedAt = this.startedAt;
            debate.endedAt = this.endedAt;
            debate.updatedAt = this.updatedAt;
            debate.format = this.format;
            debate.activeTurn = this.activeTurn;
            return debate;
        }

    }
}
