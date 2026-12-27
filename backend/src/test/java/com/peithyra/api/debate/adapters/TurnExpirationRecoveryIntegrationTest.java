package com.peithyra.api.debate.adapters;

import com.peithyra.api.TestcontainersConfiguration;
import com.peithyra.api.debate.internal.adapters.scheduling.TurnExpiration;
import com.peithyra.api.debate.internal.adapters.scheduling.TurnExpirationScheduler;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.domain.*;
import com.peithyra.api.debate.internal.domain.events.ActiveTurnChanged;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.verify;

@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@DirtiesContext
class TurnExpirationRecoveryIntegrationTest {
    private static final UUID LIVE = UUID.randomUUID();
    private static final UUID OVERDUE = UUID.randomUUID();
    private static final UUID LAST = UUID.randomUUID();

    @Autowired private DebateRepository debates;
    @MockitoSpyBean private TurnExpirationScheduler scheduler;

    @Test
    void startupRestoresPendingAlarmAndAdvancesOverdueDebatesBeforeReturning() {
        var live = debates.findById(LIVE).orElseThrow().getActiveTurn();
        assertEquals(1, live.interventionNumber());
        verify(scheduler).scheduleTurnExpiration(new TurnExpiration(LIVE, 1, 1, live.startedAt().plusMillis(60500)));

        var next = debates.findById(OVERDUE).orElseThrow().getActiveTurn();
        assertEquals(2, next.interventionNumber());
        var changed = ArgumentCaptor.forClass(ActiveTurnChanged.class);
        verify(scheduler).scheduleTurnExpiration(changed.capture());
        var start = changed.getValue().startedAt();
        // PostgreSQL rounds the persisted timestamp to microseconds.
        assertTrue(Duration.between(start, next.startedAt()).abs().toNanos() < 1000);
        verify(scheduler).scheduleTurnExpiration(new TurnExpiration(OVERDUE, 1, 2, start.plusMillis(60500)));

        var finished = debates.findById(LAST).orElseThrow();
        assertEquals(DebateStatus.DONE, finished.getStatus());
        assertNull(finished.getActiveTurn());
        assertEquals(2, debates.findActiveTurns().size());
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class PersistedDebates {
        // Seed the database before recovery without publishing any turn events.
        @Bean
        @Order(0)
        ApplicationRunner seedDebates(JdbcTemplate jdbc, DebateRepository debates) {
            return args -> {
                var now = Instant.now().truncatedTo(ChronoUnit.SECONDS);
                saveDebate(jdbc, debates, LIVE, 1, now);
                saveDebate(jdbc, debates, OVERDUE, 1, now.minusSeconds(300));
                saveDebate(jdbc, debates, LAST, 2, now.minusSeconds(300));
            };
        }

        private void saveDebate(JdbcTemplate jdbc, DebateRepository debates, UUID id, int position, Instant start) {
            var creator = UUID.randomUUID();
            var opponent = UUID.randomUUID();
            var created = start.minusSeconds(120);
            for (var user : new UUID[]{creator, opponent}) {
                jdbc.update("""
                        INSERT INTO users (id, username, external_id, created_at, updated_at)
                        VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                        """, user, "user-" + user.toString().substring(0, 8), "test-" + user);
            }
            debates.save(new Debate.ReconstructBuilder(id, "Recovery test", "Restart", created, creator)
                    .withParticipants(Map.of(
                            creator, new Participant(creator, created, DebateSide.FOR, true),
                            opponent, new Participant(opponent, created, DebateSide.AGAINST, true)))
                    .withFormat(new DebateFormat(1, 60))
                    .withStatus(DebateStatus.ONGOING)
                    .withStartedAt(created.plusSeconds(5))
                    .withUpdatedAt(start)
                    .withActiveTurn(new ActiveTurn(id, 1, position, start))
                    .build());
        }
    }
}
