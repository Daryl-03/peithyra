package com.peithyra.api.debate.internal.domain;

import java.util.UUID;

public record Reaction(
        UUID messageId,
        UUID userId,
        ReactionType type
) {
}
