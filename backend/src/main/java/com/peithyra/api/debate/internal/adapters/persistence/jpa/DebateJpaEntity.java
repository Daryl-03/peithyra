package com.peithyra.api.debate.internal.adapters.persistence.jpa;


import com.peithyra.api.debate.internal.domain.Debate;
import com.peithyra.api.debate.internal.domain.DebateFormat;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;

import java.time.Instant;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

@Entity
@Table(name = "debates")
public class DebateJpaEntity {
    @Id
    private UUID id;

    private String proposition;
    private String description;
    @Enumerated(EnumType.STRING)
    private DebateStatus status;
    private UUID creatorId;
    private Instant createdAt;
    private Instant updatedAt;
    private Instant startedAt;
    private Instant endedAt;
    private int numberOfTurns;
    private int turnTimeLimitSeconds;
    private int participantsPerSide;
    @Embedded
    private ActiveTurnEmbeddable activeTurn;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(
            name = "debate_participants",
            joinColumns = @JoinColumn(name = "debate_id")
    )
    @BatchSize(size = 50)
    @MapKeyColumn(name = "user_id")
    private Map<UUID, ParticipantJpaEmbeddable> participants;

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        DebateJpaEntity that = (DebateJpaEntity) o;
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }

    public static DebateJpaEntity fromDomain(Debate debate) {
        DebateJpaEntity entity = new DebateJpaEntity();

        entity.id = debate.getId();
        entity.proposition = debate.getProposition();
        entity.description = debate.getDescription();
        entity.status = debate.getStatus();
        entity.creatorId = debate.getCreatorId();
        entity.createdAt = debate.getCreatedAt();
        entity.updatedAt = debate.getUpdatedAt();
        entity.startedAt = debate.getStartedAt();
        entity.endedAt = debate.getEndedAt();
        entity.numberOfTurns = debate.getFormat().numberOfTurns();
        entity.turnTimeLimitSeconds = debate.getFormat().turnTimeLimitSeconds();
        entity.participantsPerSide = debate.getFormat().participantsPerSide();
        entity.activeTurn = debate.getActiveTurn() != null ? ActiveTurnEmbeddable.fromDomain(debate.getActiveTurn()) : null;
        entity.participants = debate.getParticipants().entrySet().stream()
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        entry -> ParticipantJpaEmbeddable.fromDomain(entry.getValue())
                ));

        return entity;
    }

    public UUID getId() {
        return id;
    }

    public Map<UUID, ParticipantJpaEmbeddable> getParticipants() {
        return participants;
    }

    public static Debate toDomain(DebateJpaEntity entity) {

        return new Debate.ReconstructBuilder(
                entity.id,
                entity.proposition,
                entity.description,
                entity.createdAt,
                entity.creatorId
        )
                .withStatus(entity.status)
                .withParticipants(entity.participants.entrySet().stream()
                        .collect(Collectors.toMap(
                                Map.Entry::getKey,
                                entry -> ParticipantJpaEmbeddable.toDomain(entry.getValue(), entry.getKey())
                        ))
                )
                .withStartedAt(entity.startedAt)
                .withEndedAt(entity.endedAt)
                .withUpdatedAt(entity.updatedAt)
                .withFormat(
                        new DebateFormat(
                                entity.numberOfTurns,
                                entity.turnTimeLimitSeconds,
                                entity.participantsPerSide
                        )
                )
                .withActiveTurn(entity.activeTurn != null ? ActiveTurnEmbeddable.toDomain(entity.activeTurn, entity.id) : null)
                .build();
    }
}
