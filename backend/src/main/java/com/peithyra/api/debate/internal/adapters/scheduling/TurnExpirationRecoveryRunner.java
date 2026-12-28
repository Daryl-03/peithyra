package com.peithyra.api.debate.internal.adapters.scheduling;

import com.peithyra.api.debate.internal.application.port.in.ExpireTurnUseCase;
import com.peithyra.api.debate.internal.application.port.in.FindActiveTurnsUseCase;
import com.peithyra.api.debate.internal.domain.TurnExpirationResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class TurnExpirationRecoveryRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(TurnExpirationRecoveryRunner.class);
    private final FindActiveTurnsUseCase findActiveTurns;
    private final ExpireTurnUseCase expireTurn;
    private final TurnExpirationScheduler scheduler;

    public TurnExpirationRecoveryRunner(FindActiveTurnsUseCase findActiveTurns,
                                        ExpireTurnUseCase expireTurn,
                                        TurnExpirationScheduler scheduler) {
        this.findActiveTurns = findActiveTurns;
        this.expireTurn = expireTurn;
        this.scheduler = scheduler;
    }

    @Override
    public void run(ApplicationArguments args) {
        var activeTurns = findActiveTurns.execute();
        int scheduled = 0;
        int expired = 0;
        for (var turn : activeTurns) {
            var expiration = TurnExpiration.from(turn);
            if (Instant.now().isBefore(expiration.expiresAt())) {
                scheduler.scheduleTurnExpiration(expiration);
                scheduled++;
                continue;
            }

            TurnExpirationResult result;
            try {
                result = expireTurn.execute(turn.debateId(), turn.turnNumber(), turn.interventionNumber());
            } catch (RuntimeException failure) {
                throw new IllegalStateException(
                        "debate.recovery.failed debateId=%s turn=%d intervention=%d"
                                .formatted(turn.debateId(), turn.turnNumber(), turn.interventionNumber()),
                        failure);
            }
            if (result == TurnExpirationResult.TOO_EARLY) {
                scheduler.scheduleTurnExpiration(expiration);
                scheduled++;
            } else if (result == TurnExpirationResult.EXPIRED) {
                expired++;
                log.info("debate.turn.expired debateId={} turn={} intervention={} source=recovery",
                        turn.debateId(), turn.turnNumber(), turn.interventionNumber());
            }
        }
        log.info("debate.recovery.completed active={} scheduled={} expired={} ignored={}",
                activeTurns.size(), scheduled, expired, activeTurns.size() - scheduled - expired);
    }
}
