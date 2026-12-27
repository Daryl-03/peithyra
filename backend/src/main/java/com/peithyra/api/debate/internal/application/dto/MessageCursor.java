package com.peithyra.api.debate.internal.application.dto;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public record MessageCursor(Instant createdAt, UUID id) {
    public MessageCursor {
        Objects.requireNonNull(createdAt, "createdAt is required");
        Objects.requireNonNull(id, "id is required");
    }
}
