package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.util.UUID;

@Embeddable
public record ReactionId(
        @Column(name = "message_id", nullable = false) UUID messageId,
        @Column(name = "user_id", nullable = false) UUID userId
) {
}
