package com.peithyra.api.debate.adapters;

import com.peithyra.api.debate.internal.adapters.events.DebateLifecycleLogger;
import com.peithyra.api.debate.internal.adapters.scheduling.TurnExpirationRecoveryRunner;
import com.peithyra.api.debate.internal.adapters.scheduling.TurnExpirationScheduler;
import com.peithyra.api.debate.internal.application.dto.ActiveTurnForRecovery;
import com.peithyra.api.debate.internal.application.port.in.ExpireTurnUseCase;
import com.peithyra.api.debate.internal.application.port.in.FindActiveTurnsUseCase;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import com.peithyra.api.debate.internal.domain.TurnExpirationResult;
import com.peithyra.api.debate.internal.domain.events.DebateStatusChanged;
import com.peithyra.api.debate.internal.domain.events.ParticipantsChanged;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(OutputCaptureExtension.class)
class DebateLoggingTest {
    private final UUID id = UUID.randomUUID();
    private final FindActiveTurnsUseCase find = mock(FindActiveTurnsUseCase.class);
    private final ExpireTurnUseCase expire = mock(ExpireTurnUseCase.class);
    private final TurnExpirationRecoveryRunner recovery =
            new TurnExpirationRecoveryRunner(find, expire, mock(TurnExpirationScheduler.class));

    @Test
    void correlatesStatusChangesByDebate(CapturedOutput output) {
        var listener = new DebateLifecycleLogger();
        listener.onParticipantsChanged(new ParticipantsChanged(id, DebateStatus.WAITING_FOR_READY));
        listener.onStatusChanged(new DebateStatusChanged(id, DebateStatus.ONGOING, Instant.EPOCH));
        listener.onStatusChanged(new DebateStatusChanged(id, DebateStatus.DONE, Instant.EPOCH));

        assertThat(output.getAll())
                .contains("debate.participants_changed debateId=" + id + " status=WAITING_FOR_READY")
                .contains("debate.status_changed debateId=" + id + " status=ONGOING")
                .contains("debate.status_changed debateId=" + id + " status=DONE");
    }

    @Test
    void distinguishesRecoveredAndStaleTurns(CapturedOutput output) {
        var other = UUID.randomUUID();
        when(find.execute()).thenReturn(List.of(
                new ActiveTurnForRecovery(id, 3, 2, Instant.EPOCH, 60),
                new ActiveTurnForRecovery(other, 1, 1, Instant.EPOCH, 60)));
        when(expire.execute(id, 3, 2)).thenReturn(TurnExpirationResult.EXPIRED);
        when(expire.execute(other, 1, 1)).thenReturn(TurnExpirationResult.IGNORED);

        recovery.run(new DefaultApplicationArguments());

        assertThat(output.getAll())
                .contains("debate.turn.expired debateId=" + id + " turn=3 intervention=2 source=recovery")
                .doesNotContain("debate.turn.expired debateId=" + other)
                .contains("debate.recovery.completed active=2 scheduled=0 expired=1 ignored=1");
    }

    @Test
    void propagatesRecoveryFailureWithContextWithoutLoggingItTwice(CapturedOutput output) {
        var args = new DefaultApplicationArguments();
        var failure = new IllegalStateException("private details");
        when(find.execute()).thenReturn(List.of(new ActiveTurnForRecovery(id, 3, 2, Instant.EPOCH, 60)));
        when(expire.execute(id, 3, 2)).thenThrow(failure);

        var thrown = assertThrows(IllegalStateException.class, () -> recovery.run(args));

        assertThat(thrown)
                .hasCause(failure)
                .hasMessage("debate.recovery.failed debateId=%s turn=3 intervention=2", id);
        assertThat(output.getAll())
                .doesNotContain("debate.recovery.failed", "private details", "debate.recovery.completed");
    }
}
