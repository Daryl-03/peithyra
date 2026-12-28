package com.peithyra.api.debate.internal.adapters.events;

import com.peithyra.api.debate.internal.domain.events.DebateStatusChanged;
import com.peithyra.api.debate.internal.domain.events.ParticipantsChanged;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class DebateLifecycleLogger {
    private static final Logger log = LoggerFactory.getLogger(DebateLifecycleLogger.class);

    // Transactional listeners run after commit, so rolled-back transitions stay silent.
    @TransactionalEventListener
    public void onStatusChanged(DebateStatusChanged event) {
        log.info("debate.status_changed debateId={} status={} changedAt={}",
                event.debateId(), event.newStatus(), event.changedAt());
    }

    @TransactionalEventListener
    public void onParticipantsChanged(ParticipantsChanged event) {
        log.info("debate.participants_changed debateId={} status={}", event.debateId(), event.newStatus());
    }
}
