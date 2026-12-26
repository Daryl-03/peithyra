package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import com.peithyra.api.debate.internal.domain.Message;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "messages")
public class MessageJpaEntity {
    @Id
    private UUID id;

    @Column(name = "debate_id", nullable = false)
    private UUID debateId;

    @Column(name = "participant_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 500)
    private String content;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected MessageJpaEntity() {}

    public static MessageJpaEntity fromDomain(Message message) {
        var entity = new MessageJpaEntity();
        entity.id = message.getId();
        entity.debateId = message.getDebateId();
        entity.userId = message.getUserId();
        entity.content = message.getContent();
        entity.createdAt = message.getCreatedAt();
        return entity;
    }

    public static Message toDomain(MessageJpaEntity entity) {
        return new Message(entity.id, entity.content, entity.userId, entity.debateId, entity.createdAt);
    }
}
