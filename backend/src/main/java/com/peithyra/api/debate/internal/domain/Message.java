package com.peithyra.api.debate.internal.domain;

import java.time.Instant;
import java.util.UUID;

public class Message {
    private final UUID id;
    private final String content;
    private final UUID userId;
    private final UUID debateId;
    private final Instant createdAt;

    public Message(String content, UUID userId, UUID debateId) {
        this.id = UUID.randomUUID();
        this.content = content;
        this.userId = userId;
        this.debateId = debateId;
        this.createdAt = Instant.now();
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
