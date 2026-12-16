package com.peithyra.api.debate.api;

import java.util.UUID;

public interface DebateAccess {

    boolean canAccessDebate(UUID debateId, UUID userId);
}
