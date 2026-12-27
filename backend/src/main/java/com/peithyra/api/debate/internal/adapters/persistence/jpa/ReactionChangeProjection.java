package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import com.peithyra.api.debate.internal.domain.ReactionType;
import org.jspecify.annotations.Nullable;

public interface ReactionChangeProjection {
    @Nullable ReactionType getOldType();
    @Nullable ReactionType getNewType();
}
