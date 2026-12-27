package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import java.time.Instant;
import java.util.UUID;

public interface ActiveTurnProjection {
    UUID getDebateId();
    int getTurnNumber();
    int getInterventionNumber();
    Instant getStartedAt();
    int getTurnTimeLimitSeconds();
}
