package com.peithyra.api.debate.adapters;

import com.peithyra.api.TestcontainersConfiguration;
import com.peithyra.api.debate.internal.application.dto.MessageCursor;
import com.peithyra.api.debate.internal.application.port.in.ExpireTurnUseCase;
import com.peithyra.api.debate.internal.application.port.in.GetMessageHistoryUseCase;
import com.peithyra.api.debate.internal.application.port.in.ReadDebateUseCase;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import com.peithyra.api.debate.internal.domain.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.InvalidDataAccessApiUsageException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.awaitility.Awaitility.await;
import static org.junit.jupiter.api.Assertions.*;

@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class LivePersistenceIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private TransactionTemplate transactions;
    @Autowired private DebateRepository debates;
    @Autowired private MessageRepository messages;
    @Autowired private GetMessageHistoryUseCase history;
    @Autowired private ReadDebateUseCase read;
    @Autowired private ExpireTurnUseCase expire;

    private final UUID id = UUID.randomUUID();
    private final UUID author = UUID.randomUUID();
    private final UUID opponent = UUID.randomUUID();
    private final Instant start = Instant.parse("2026-01-01T10:00:00.123456Z");

    @BeforeEach
    void setUp() {
        for (var user : List.of(author, opponent)) {
            jdbc.update("""
                    insert into users (id, username, external_id, created_at, updated_at)
                    values (?, ?, ?, now(), now())
                    """, user, user.toString(), user.toString());
        }
        saveDebate(id);
    }

    private void saveDebate(UUID debateId) {
        debates.save(new Debate.ReconstructBuilder(debateId, "Test", "", start, author)
                .withStatus(DebateStatus.ONGOING).withUpdatedAt(start).withStartedAt(start)
                .withParticipants(Map.of(author, new Participant(author, start, DebateSide.FOR, true),
                        opponent, new Participant(opponent, start, DebateSide.AGAINST, true)))
                .withFormat(new DebateFormat(1, 60))
                .withActiveTurn(new ActiveTurn(debateId, 1, 1, start)).build());
    }

    @Test
    void restoresTheActiveTurnAndClearsItOnCompletion() {
        var turn = read.execute(id).activeTurn();
        assertEquals(1, turn.turnNumber());
        assertEquals(1, turn.interventionNumber());
        assertEquals(start, turn.startedAt());
        var debate = debates.findById(id).orElseThrow();
        debate.endTurn(author, 1, 1, start.plusSeconds(1));
        debate.endTurn(opponent, 1, 2, start.plusSeconds(2));
        debates.save(debate);
        var finished = debates.findById(id).orElseThrow();
        assertEquals(DebateStatus.DONE, finished.getStatus());
        assertEquals(start.plusSeconds(2), finished.getEndedAt());
        assertNull(finished.getActiveTurn());
    }

    @Test
    void pagesAcrossEqualTimestampsWithoutDuplicatesOrMessagesFromOtherDebates() {
        var other = UUID.randomUUID();
        saveDebate(other);
        messages.save(new Message("other debate", author, other, start.plusSeconds(1)));
        var high = new UUID(-1L, -1L);
        var low = new UUID(0, 1);
        messages.save(new Message(low, "second", author, id, start));
        messages.save(new Message(high, "first", author, id, start));
        messages.save(new Message("third", author, id, start.minusSeconds(1)));

        var page = history.execute(id, null, 1, null);
        assertEquals(new MessageCursor(start, high), page.nextCursor());
        assertEquals("first", page.messages().getFirst().content());
        assertEquals(author, page.messages().getFirst().userId());
        var rest = history.execute(id, page.nextCursor(), 2, null);
        assertEquals(List.of("second", "third"), rest.messages().stream().map(m -> m.content()).toList());
        assertNull(rest.nextCursor());
        assertTrue(messages.existsByIdAndDebateId(low, id));
        assertFalse(messages.existsByIdAndDebateId(low, other));
    }

    @Test
    void rejectsNonPositiveRepositoryLimits() {
        var error = assertThrows(InvalidDataAccessApiUsageException.class,
                () -> messages.findMessages(id, null, 0));
        assertInstanceOf(IllegalArgumentException.class, error.getCause());
    }

    @Test
    void expirationWaitsForFinalDraftAndCannotAdvanceTheNextSlot() throws Exception {
        // Use the domain clock for the draft, so a slow test runner cannot miss the grace window.
        var draftTime = start.plusMillis(60250);
        try (var executor = Executors.newSingleThreadExecutor()) {
            var alarm = transactions.execute(status -> {
                var debate = debates.findByIdForUpdate(id).orElseThrow();
                var task = executor.submit(() -> expire.execute(id, 1, 1));
                // Poll on this transaction's connection until PostgreSQL confirms the competing lock.
                await().pollInSameThread().atMost(Duration.ofSeconds(5)).until(() ->
                        Boolean.TRUE.equals(jdbc.queryForObject("""
                                select exists (select 1 from pg_stat_activity
                                  where pg_backend_pid() = any(pg_blocking_pids(pid)))
                                """, Boolean.class)));
                messages.save(debate.sendMessage(author, "final draft", draftTime));
                debates.save(debate);
                return task;
            });
            alarm.get(5, TimeUnit.SECONDS);
        }
        var restored = debates.findById(id).orElseThrow();
        assertEquals(new ActiveTurn(id, 1, 2, draftTime), restored.getActiveTurn());
        assertEquals(List.of("final draft"), messages.findMessages(id, null, 10).stream().map(Message::getContent).toList());
    }
}
