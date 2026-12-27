package com.peithyra.api.debate.internal.application.port.out;

import com.peithyra.api.debate.internal.application.dto.ReactionSummary;
import com.peithyra.api.debate.internal.domain.Reaction;
import com.peithyra.api.debate.internal.domain.ReactionChange;
import org.jspecify.annotations.Nullable;

import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface ReactionRepository {
    /** Empty when the user already has this reaction. */
    Optional<ReactionChange> save(Reaction reaction);

    /** Empty when the user has no reaction to remove. */
    Optional<ReactionChange> delete(UUID messageId, UUID userId);

    /** Includes an empty summary for every requested message without reactions. */
    Map<UUID, ReactionSummary> findSummariesByMessageIds(Set<UUID> messageIds, @Nullable UUID userId);
}
