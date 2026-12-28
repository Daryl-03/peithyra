package com.peithyra.api.debate.adapters;

import com.peithyra.api.debate.internal.adapters.scheduling.TurnExpirationScheduler;
import com.peithyra.api.debate.internal.application.port.in.ExpireTurnUseCase;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import com.peithyra.api.debate.internal.domain.TurnExpirationResult;
import com.peithyra.api.debate.internal.domain.events.ActiveTurnChanged;
import com.peithyra.api.debate.internal.domain.events.DebateStatusChanged;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.springframework.scheduling.TaskScheduler;

import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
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

    private Runnable firstAlarm(ActiveTurnChanged event) {
        doAnswer(invocation -> mock(ScheduledFuture.class))
                .when(scheduler).schedule(any(Runnable.class), any(Instant.class));
        timers.scheduleTurnExpiration(event);
        var alarm = ArgumentCaptor.forClass(Runnable.class);
        verify(scheduler).schedule(alarm.capture(), eq(event.expiresAt()));
        return alarm.getValue();
    }

    @Test
    void propagatesExpirationFailureWithContextWithoutRetrying() {
        var alarm = firstAlarm(slot(2, 1));
        var failure = new IllegalStateException("private details");
        when(expire.execute(id, 2, 1)).thenThrow(failure);

        var thrown = assertThrows(IllegalStateException.class, alarm::run);

        assertThat(thrown)
                .hasCause(failure)
                .hasMessage("debate.turn.expiration_failed debateId=%s turn=2 intervention=1", id);
        verifyNoMoreInteractions(scheduler);
    }

    @Test
    void retriesEarlyAlarmsUntilExpiredWithoutMovingTheDeadline() {
        var event = slot(1, 1);
        var alarm = firstAlarm(event);
        when(expire.execute(id, 1, 1)).thenReturn(TurnExpirationResult.TOO_EARLY,
                TurnExpirationResult.TOO_EARLY, TurnExpirationResult.EXPIRED);
        alarm.run();
        var retryAt = event.expiresAt().plusMillis(10);
        var retry = ArgumentCaptor.forClass(Runnable.class);
        verify(scheduler).schedule(retry.capture(), eq(retryAt));
        retry.getValue().run();
        verify(scheduler, times(2)).schedule(retry.capture(), eq(retryAt));
        retry.getValue().run();
        verify(expire, times(3)).execute(id, 1, 1);
        verifyNoMoreInteractions(scheduler);
    }

    @Test
    void doesNotRetryIgnoredAlarms() {
        var alarm = firstAlarm(slot(1, 1));
        when(expire.execute(id, 1, 1)).thenReturn(TurnExpirationResult.IGNORED);
        alarm.run();
        verifyNoMoreInteractions(scheduler);
    }

    @Test
    void concurrentHandoverKeepsTheNextAlarm() throws Exception {
        var alarm = firstAlarm(slot(1, 1));
        var next = slot(1, 2);
        var started = new CompletableFuture<Void>();
        var resume = new CompletableFuture<Void>();
        when(expire.execute(id, 1, 1)).thenAnswer(invocation -> {
            started.complete(null);
            resume.get(5, TimeUnit.SECONDS);
            return TurnExpirationResult.TOO_EARLY;
        });
        var running = CompletableFuture.runAsync(alarm);
        try {
            started.get(5, TimeUnit.SECONDS);
            timers.scheduleTurnExpiration(next);
        } finally {
            resume.complete(null);
        }
        running.get(5, TimeUnit.SECONDS);
        var nextAlarm = ArgumentCaptor.forClass(Runnable.class);
        verify(scheduler).schedule(nextAlarm.capture(), eq(next.expiresAt()));
        verifyNoMoreInteractions(scheduler);
        nextAlarm.getValue().run();
        verify(expire).execute(id, 1, 2);
    }

    @Test
    void earlyAlarmCannotRestoreACanceledTimer() {
        var alarm = firstAlarm(slot(1, 1));
        when(expire.execute(id, 1, 1)).thenAnswer(invocation -> {
            timers.cancelTurnExpiration(new DebateStatusChanged(id, DebateStatus.DONE, Instant.EPOCH));
            return TurnExpirationResult.TOO_EARLY;
        });
        alarm.run();
        verifyNoMoreInteractions(scheduler);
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
