package com.peithyra.api.debate.internal.domain;

import org.jspecify.annotations.Nullable;

import java.util.Map;

public record ReactionChange(@Nullable ReactionType oldType, @Nullable ReactionType newType) {
    public ReactionChange {
        if (oldType == newType) {
            throw new IllegalArgumentException("A reaction change requires different types");
        }
    }

    public Map<ReactionType, Integer> deltas() {
        if (oldType == null) {
            return Map.of(newType, 1);
        }
        if (newType == null) {
            return Map.of(oldType, -1);
        }
        return Map.of(oldType, -1, newType, 1);
    }
}
