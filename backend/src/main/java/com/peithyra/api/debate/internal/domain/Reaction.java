package com.peithyra.api.debate.internal.domain;

import java.util.UUID;

public record Reaction(
        UUID id,
        UUID messageId,
        UUID userId,
        String emoji
) {
}
