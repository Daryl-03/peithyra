package com.peithyra.api.debate.internal.adapters.scheduling;

import com.peithyra.api.debate.internal.application.port.in.ExpireTurnUseCase;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import com.peithyra.api.debate.internal.domain.TurnExpirationResult;
import com.peithyra.api.debate.internal.domain.events.ActiveTurnChanged;
import com.peithyra.api.debate.internal.domain.events.DebateStatusChanged;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ScheduledFuture;

@Component
public class TurnExpirationScheduler {
    private static final Logger log = LoggerFactory.getLogger(TurnExpirationScheduler.class);
    private static final long RETRY_MARGIN_MILLIS = 10;
    private final TaskScheduler taskScheduler;
    private final ExpireTurnUseCase expireTurn;
    private final ConcurrentHashMap<UUID, ScheduledTurn> scheduledTasks = new ConcurrentHashMap<>();

    public TurnExpirationScheduler(@Qualifier("turnTaskScheduler") TaskScheduler taskScheduler,
                                   ExpireTurnUseCase expireTurn) {
        this.taskScheduler = taskScheduler;
        this.expireTurn = expireTurn;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void scheduleTurnExpiration(ActiveTurnChanged event) {
        scheduleTurnExpiration(TurnExpiration.from(event));
    }

    public void scheduleTurnExpiration(TurnExpiration expiration){
        scheduledTasks.compute(expiration.debateId(), (debateId, current) -> {
            if (current != null && current.isSameOrLaterThan(expiration)) {
                return current;
            }
            var next = schedule(expiration, expiration.expiresAt());
            if (current != null) {
                current.task().cancel(false);
            }
            return next;
        });
    }

    private ScheduledTurn schedule(TurnExpiration turnExpiration, Instant at) {
        var task = taskScheduler.schedule(() -> expire(turnExpiration), at);
        return new ScheduledTurn(turnExpiration.turnNumber(), turnExpiration.interventionNumber(), task);
    }

    private void expire(TurnExpiration expiration) {
        TurnExpirationResult result;
        try {
            result = expireTurn.execute(expiration.debateId(), expiration.turnNumber(), expiration.interventionNumber());
        } catch (RuntimeException failure) {
            throw new IllegalStateException(
                    "debate.turn.expiration_failed debateId=%s turn=%d intervention=%d"
                            .formatted(expiration.debateId(), expiration.turnNumber(), expiration.interventionNumber()),
                    failure);
        }
        if (result == TurnExpirationResult.EXPIRED) {
            log.info("debate.turn.expired debateId={} turn={} intervention={}",
                    expiration.debateId(), expiration.turnNumber(), expiration.interventionNumber());
        }
        if (result == TurnExpirationResult.TOO_EARLY) {
            // A handover or cancellation may have committed while the alarm was running.
            scheduledTasks.computeIfPresent(expiration.debateId(), (id, current) -> {
                if (current.turnNumber() != expiration.turnNumber()
                        || current.interventionNumber() != expiration.interventionNumber()) {
                    return current;
                }
                return schedule(expiration, expiration.expiresAt().plusMillis(RETRY_MARGIN_MILLIS));
            });
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void cancelTurnExpiration(DebateStatusChanged event) {
        if (event.newStatus() == DebateStatus.DONE || event.newStatus() == DebateStatus.CANCELED) {
            var current = scheduledTasks.remove(event.debateId());
            if (current != null) {
                current.task().cancel(false);
            }
        }
    }

    private record ScheduledTurn(int turnNumber, int interventionNumber, ScheduledFuture<?> task) {
        boolean isSameOrLaterThan(TurnExpiration event) {
            return turnNumber > event.turnNumber()
                    || (turnNumber == event.turnNumber() && interventionNumber >= event.interventionNumber());
        }
    }
}
