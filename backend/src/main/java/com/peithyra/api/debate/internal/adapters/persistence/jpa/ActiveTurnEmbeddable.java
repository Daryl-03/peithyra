package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import com.peithyra.api.debate.internal.domain.ActiveTurn;
import jakarta.persistence.Embeddable;

import java.time.Instant;
import java.util.UUID;

@Embeddable
public class ActiveTurnEmbeddable {
    private int turnNumber;
    private int interventionNumber;
    private Instant interventionStartedAt;

    public int getTurnNumber() {
        return turnNumber;
    }

    public void setTurnNumber(int turnNumber) {
        this.turnNumber = turnNumber;
    }

    public int getInterventionNumber() {
        return interventionNumber;
    }

    public void setInterventionNumber(int interventionNumber) {
        this.interventionNumber = interventionNumber;
    }

    public Instant getInterventionStartedAt() {
        return interventionStartedAt;
    }

    public void setInterventionStartedAt(java.time.Instant interventionStartedAt) {
        this.interventionStartedAt = interventionStartedAt;
    }

    public static ActiveTurnEmbeddable fromDomain(ActiveTurn activeTurn) {
        ActiveTurnEmbeddable embeddable = new ActiveTurnEmbeddable();
        embeddable.setTurnNumber(activeTurn.turnNumber());
        embeddable.setInterventionNumber(activeTurn.interventionNumber());
        embeddable.setInterventionStartedAt(activeTurn.startedAt());
        return embeddable;
    }

    public static ActiveTurn toDomain(ActiveTurnEmbeddable embeddable, UUID debateId) {
        return new ActiveTurn(
                debateId,
                embeddable.getTurnNumber(),
                embeddable.getInterventionNumber(),
                embeddable.getInterventionStartedAt()
        );
    }
}
