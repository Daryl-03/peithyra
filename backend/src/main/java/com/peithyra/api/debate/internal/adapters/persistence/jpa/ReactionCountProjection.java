package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import com.peithyra.api.debate.internal.domain.ReactionType;

import java.util.UUID;

public interface ReactionCountProjection {
    UUID getMessageId();
    ReactionType getType();
    long getReactionCount();
    boolean getIsMine();
}
