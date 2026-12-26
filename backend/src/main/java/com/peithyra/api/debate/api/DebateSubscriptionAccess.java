package com.peithyra.api.debate.api;

import java.util.UUID;

public interface DebateSubscriptionAccess {

    boolean canSubscribeToDebate(UUID debateId);
}
