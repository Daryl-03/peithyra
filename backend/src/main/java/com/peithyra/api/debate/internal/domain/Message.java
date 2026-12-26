package com.peithyra.api.debate.internal.domain;

import com.peithyra.api.debate.internal.domain.exceptions.InvalidMessageContentException;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public class Message {
    private final UUID id;
    private final String content;
    private final UUID userId;
    private final UUID debateId;
    private final Instant createdAt;

    private static final int MAX_CONTENT_LENGTH = 500;

    public Message(String content, UUID userId, UUID debateId, Instant createdAt) {
        this(UUID.randomUUID(), content, userId, debateId, createdAt);
    }

    public Message(UUID id, String content, UUID userId, UUID debateId, Instant createdAt) {
        this.id = Objects.requireNonNull(id, "Message id is required");
        if (content == null || content.isBlank() || content.trim().isBlank()) {
            throw new InvalidMessageContentException("Message content cannot be null or blank");
        }
        if (content.length() > MAX_CONTENT_LENGTH) {
            throw new InvalidMessageContentException("Message content cannot exceed " + MAX_CONTENT_LENGTH + " characters");
        }
        this.content = content;
        this.userId = userId;
        this.debateId = debateId;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public String getContent() {
        return content;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getDebateId() {
        return debateId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
