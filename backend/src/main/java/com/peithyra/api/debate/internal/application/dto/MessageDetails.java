package com.peithyra.api.debate.internal.application.dto;

import com.peithyra.api.debate.internal.domain.Message;

import java.time.Instant;
import java.util.UUID;

public record MessageDetails(
        UUID id,
        String content,
        UUID userId,
        UUID debateId,
        Instant createdAt,
        ReactionSummary reactions
) {
    public static MessageDetails from(Message message, ReactionSummary reactions) {
        return new MessageDetails(
                message.getId(), message.getContent(), message.getUserId(),
                message.getDebateId(), message.getCreatedAt(), reactions
        );
    }
}
