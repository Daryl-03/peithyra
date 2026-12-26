package com.peithyra.api.debate.internal.domain.policy;

import com.peithyra.api.debate.internal.domain.Debate;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import org.jspecify.annotations.Nullable;

import java.util.Collections;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;

public final class DebateAccessPolicy {
    private static final Set<DebateStatus> SUBSCRIBABLE_STATUSES = Collections.unmodifiableSet(EnumSet.of(
            DebateStatus.ONGOING,
            DebateStatus.WAITING_FOR_READY,
            DebateStatus.WAITING_FOR_OPPONENT
    ));
    private static final Set<DebateStatus> VIEWABLE_STATUSES = Collections.unmodifiableSet(EnumSet.of(
            DebateStatus.ONGOING,
            DebateStatus.WAITING_FOR_READY,
            DebateStatus.WAITING_FOR_OPPONENT,
            DebateStatus.DONE
    ));
    private static final Set<DebateStatus> MESSAGE_READABLE_STATUSES = Collections.unmodifiableSet(EnumSet.of(
            DebateStatus.ONGOING,
            DebateStatus.DONE
    ));

    public static Set<DebateStatus> getViewableStatuses() {
        return VIEWABLE_STATUSES;
    }

    private DebateAccessPolicy() {
    }

    public static boolean canView(Debate debate) {
        return VIEWABLE_STATUSES.contains(debate.getStatus());
    }

    public static boolean canReadMessages(Debate debate) {
        return MESSAGE_READABLE_STATUSES.contains(debate.getStatus());
    }

    public static boolean canSubscribe(Debate debate) {
        return SUBSCRIBABLE_STATUSES.contains(debate.getStatus());
    }

    public static boolean canReact(Debate debate, @Nullable UUID userId) {
        return userId != null && canReadMessages(debate);
    }
}
