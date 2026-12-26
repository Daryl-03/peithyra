package com.peithyra.api.debate.internal.application.dto;

import com.peithyra.api.debate.internal.domain.ReactionType;
import org.jspecify.annotations.Nullable;

import java.util.Map;

public record ReactionSummary(Map<ReactionType, Long> counts, @Nullable ReactionType myReaction) {
    public static final ReactionSummary EMPTY = new ReactionSummary(Map.of(), null);

    public ReactionSummary {
        counts = Map.copyOf(counts);
    }
}
