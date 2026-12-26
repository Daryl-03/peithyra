package com.peithyra.api.debate.internal.domain.policy;

import com.peithyra.api.debate.internal.domain.Debate;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import org.jspecify.annotations.Nullable;

import java.util.UUID;

public final class DebateAccessPolicy {

    private DebateAccessPolicy() {
    }

    public static boolean canView(Debate debate) {
        return debate.getStatus() != DebateStatus.CANCELED;
    }

    public static boolean canReadMessages(Debate debate) {
        return debate.getStatus() == DebateStatus.ONGOING || debate.getStatus() == DebateStatus.DONE;
    }

    public static boolean canSubscribe(Debate debate) {
        return debate.getStatus() == DebateStatus.ONGOING || debate.getStatus() == DebateStatus.WAITING_FOR_READY || debate.getStatus() == DebateStatus.WAITING_FOR_OPPONENT;
    }

    public static boolean canReact(Debate debate, @Nullable UUID userId) {
        return userId != null && canReadMessages(debate);
    }
}
