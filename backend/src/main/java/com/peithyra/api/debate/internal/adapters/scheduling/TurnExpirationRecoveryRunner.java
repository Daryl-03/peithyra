package com.peithyra.api.debate.internal.adapters.scheduling;

import com.peithyra.api.debate.internal.application.port.in.ExpireTurnUseCase;
import com.peithyra.api.debate.internal.application.port.in.FindActiveTurnsUseCase;
import com.peithyra.api.debate.internal.domain.TurnExpirationResult;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class TurnExpirationRecoveryRunner implements ApplicationRunner {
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
        for (var turn : findActiveTurns.execute()) {
            var expiration = TurnExpiration.from(turn);
            if (Instant.now().isBefore(expiration.expiresAt())) {
                scheduler.scheduleTurnExpiration(expiration);
                continue;
            }

            var result = expireTurn.execute(turn.debateId(), turn.turnNumber(), turn.interventionNumber());
            if (result == TurnExpirationResult.TOO_EARLY) {
                scheduler.scheduleTurnExpiration(expiration);
            }
        }
    }
}
