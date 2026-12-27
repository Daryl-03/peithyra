package com.peithyra.api.debate.adapters;

import com.peithyra.api.debate.internal.adapters.scheduling.TurnExpirationScheduler;
import com.peithyra.api.debate.internal.application.port.in.ExpireTurnUseCase;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import com.peithyra.api.debate.internal.domain.events.ActiveTurnChanged;
import com.peithyra.api.debate.internal.domain.events.DebateStatusChanged;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.springframework.scheduling.TaskScheduler;

import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.ScheduledFuture;

import static org.mockito.Mockito.*;

class TurnExpirationSchedulerTest {
    private final UUID id = UUID.randomUUID();
    private final TaskScheduler scheduler = mock(TaskScheduler.class);
    private final ExpireTurnUseCase expire = mock(ExpireTurnUseCase.class);
    private final TurnExpirationScheduler timers = new TurnExpirationScheduler(scheduler, expire);

    private ActiveTurnChanged slot(int turn, int intervention) {
        var start = Instant.EPOCH.plusSeconds(60L * (2 * turn + intervention));
        return new ActiveTurnChanged(id, turn, intervention, start, start.plusMillis(60500));
    }

    @Test
    void replacesEarlierSlotsAndIgnoresDuplicateOrLateEvents() {
        var first = slot(1, 1);
        var second = slot(1, 2);
        var next = slot(2, 1);
        var a = mock(ScheduledFuture.class);
        var b = mock(ScheduledFuture.class);
        var c = mock(ScheduledFuture.class);
        doReturn(a, b, c).when(scheduler).schedule(any(Runnable.class), any(Instant.class));
        timers.scheduleTurnExpiration(first);
        timers.scheduleTurnExpiration(second);
        timers.scheduleTurnExpiration(first);
        timers.scheduleTurnExpiration(next);
        timers.scheduleTurnExpiration(second);
        timers.scheduleTurnExpiration(next);
        verify(a).cancel(false);
        verify(b).cancel(false);
        verifyNoInteractions(c);
        verify(scheduler).schedule(any(Runnable.class), eq(first.expiresAt()));
        verify(scheduler).schedule(any(Runnable.class), eq(second.expiresAt()));
        var alarm = ArgumentCaptor.forClass(Runnable.class);
        verify(scheduler).schedule(alarm.capture(), eq(next.expiresAt()));
        verifyNoMoreInteractions(scheduler);
        alarm.getValue().run();
        verify(expire).execute(id, 2, 1);
    }

    @ParameterizedTest
    @EnumSource(value = DebateStatus.class, names = {"DONE", "CANCELED"})
    void cancelsOnceOnlyForTerminalStatuses(DebateStatus status) {
        var task = mock(ScheduledFuture.class);
        doReturn(task).when(scheduler).schedule(any(Runnable.class), any(Instant.class));
        timers.scheduleTurnExpiration(slot(1, 1));
        timers.cancelTurnExpiration(new DebateStatusChanged(id, DebateStatus.ONGOING, Instant.EPOCH));
        verifyNoInteractions(task);
        var terminal = new DebateStatusChanged(id, status, Instant.EPOCH);
        timers.cancelTurnExpiration(terminal);
        timers.cancelTurnExpiration(terminal);
        verify(task).cancel(false);
    }
}
