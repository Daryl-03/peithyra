package com.peithyra.api.debate.internal.application.port.out;

import com.peithyra.api.debate.internal.application.dto.ReactionSummary;
import com.peithyra.api.debate.internal.domain.Reaction;
import org.jspecify.annotations.Nullable;

import java.util.Map;
import java.util.Set;
import java.util.UUID;

public interface ReactionRepository {
    /** Returns true if the reaction was added or changed. */
    boolean save(Reaction reaction);

    /** Returns true if a reaction was removed. */
    boolean delete(UUID messageId, UUID userId);

    /** Includes an empty summary for every requested message without reactions. */
    Map<UUID, ReactionSummary> findSummariesByMessageIds(Set<UUID> messageIds, @Nullable UUID userId);
}
