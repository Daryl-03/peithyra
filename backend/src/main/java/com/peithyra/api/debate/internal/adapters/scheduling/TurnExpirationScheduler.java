package com.peithyra.api.debate.internal.adapters.scheduling;

import com.peithyra.api.debate.internal.application.port.in.ExpireTurnUseCase;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import com.peithyra.api.debate.internal.domain.TurnExpirationResult;
import com.peithyra.api.debate.internal.domain.events.ActiveTurnChanged;
import com.peithyra.api.debate.internal.domain.events.DebateStatusChanged;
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
        scheduledTasks.compute(event.debateId(), (debateId, current) -> {
            if (current != null && current.isSameOrLaterThan(event)) {
                return current;
            }
            var next = schedule(event, event.expiresAt());
            if (current != null) {
                current.task().cancel(false);
            }
            return next;
        });
    }

    private ScheduledTurn schedule(ActiveTurnChanged event, Instant at) {
        var task = taskScheduler.schedule(() -> expire(event), at);
        return new ScheduledTurn(event.turnNumber(), event.interventionNumber(), task);
    }

    private void expire(ActiveTurnChanged event) {
        var result = expireTurn.execute(event.debateId(), event.turnNumber(), event.interventionNumber());
        if (result == TurnExpirationResult.TOO_EARLY) {
            // A handover or cancellation may have committed while the alarm was running.
            scheduledTasks.computeIfPresent(event.debateId(), (id, current) -> {
                if (current.turnNumber() != event.turnNumber()
                        || current.interventionNumber() != event.interventionNumber()) {
                    return current;
                }
                return schedule(event, event.expiresAt().plusMillis(RETRY_MARGIN_MILLIS));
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
        boolean isSameOrLaterThan(ActiveTurnChanged event) {
            return turnNumber > event.turnNumber()
                    || (turnNumber == event.turnNumber() && interventionNumber >= event.interventionNumber());
        }
    }
}
