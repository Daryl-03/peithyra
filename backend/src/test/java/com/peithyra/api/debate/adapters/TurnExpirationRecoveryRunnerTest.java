package com.peithyra.api.debate.adapters;

import com.peithyra.api.debate.internal.adapters.scheduling.TurnExpiration;
import com.peithyra.api.debate.internal.adapters.scheduling.TurnExpirationRecoveryRunner;
import com.peithyra.api.debate.internal.adapters.scheduling.TurnExpirationScheduler;
import com.peithyra.api.debate.internal.application.dto.ActiveTurnForRecovery;
import com.peithyra.api.debate.internal.application.port.in.ExpireTurnUseCase;
import com.peithyra.api.debate.internal.application.port.in.FindActiveTurnsUseCase;
import com.peithyra.api.debate.internal.domain.TurnExpirationResult;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.boot.DefaultApplicationArguments;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.*;

class TurnExpirationRecoveryRunnerTest {
    private final FindActiveTurnsUseCase find = mock(FindActiveTurnsUseCase.class);
    private final ExpireTurnUseCase expire = mock(ExpireTurnUseCase.class);
    private final TurnExpirationScheduler scheduler = mock(TurnExpirationScheduler.class);
    private final TurnExpirationRecoveryRunner runner = new TurnExpirationRecoveryRunner(find, expire, scheduler);
    private final UUID id = UUID.randomUUID();
    private final ActiveTurnForRecovery turn = new ActiveTurnForRecovery(id, 3, 2, Instant.EPOCH, 60);
    private final Instant expiresAt = Instant.EPOCH.plusMillis(60_500);

    @Test
    void doesNothingWithoutActiveTurns() {
        when(find.execute()).thenReturn(List.of());
        runner.run(new DefaultApplicationArguments());
        verify(find).execute();
        verifyNoInteractions(expire, scheduler);
    }

    @Test
    void preservesTheRemainingGracePeriod() {
        recoverAt(expiresAt.minusMillis(1));
        verify(scheduler).scheduleTurnExpiration(new TurnExpiration(id, 3, 2, expiresAt));
        verifyNoInteractions(expire);
    }

    @ParameterizedTest
    @EnumSource(value = TurnExpirationResult.class, names = {"EXPIRED", "IGNORED"})
    void expiresAtTheExactBoundaryWithoutReschedulingTheOldSlot(TurnExpirationResult result) {
        when(expire.execute(id, 3, 2)).thenReturn(result);
        recoverAt(expiresAt);
        verify(expire).execute(id, 3, 2);
        verifyNoInteractions(scheduler);
    }

    @Test
    void restoresAlarmIfTheDomainStillReportsTooEarly() {
        when(expire.execute(id, 3, 2)).thenReturn(TurnExpirationResult.TOO_EARLY);
        recoverAt(expiresAt);
        var order = inOrder(expire, scheduler);
        order.verify(expire).execute(id, 3, 2);
        order.verify(scheduler).scheduleTurnExpiration(new TurnExpiration(id, 3, 2, expiresAt));
    }

    private void recoverAt(Instant now) {
        when(find.execute()).thenReturn(List.of(turn));
        try (var clock = mockStatic(Instant.class, CALLS_REAL_METHODS)) {
            clock.when(Instant::now).thenReturn(now);
            runner.run(new DefaultApplicationArguments());
        }
    }
}
