package com.peithyra.api.debate.adapters;

import com.peithyra.api.TestcontainersConfiguration;
import com.peithyra.api.debate.internal.adapters.persistence.jpa.SpringDataDebateRepository;
import com.peithyra.api.debate.internal.application.dto.PagedResult;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.domain.Debate;
import com.peithyra.api.debate.internal.domain.DebateFormat;
import com.peithyra.api.debate.internal.domain.DebateSide;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
public class JpaDebateRepositoryIntegrationTest {

    @Autowired
    private DebateRepository debateRepository;

    @Autowired
    private SpringDataDebateRepository springDataDebateRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void clearDatabase() {
        springDataDebateRepository.deleteAll();
    }

    @Test
    void shouldSaveAndRetrieveDebateWithParticipants() {
        UUID debateId = UUID.randomUUID();
        UUID creatorId = UUID.randomUUID();
        DebateFormat format = new DebateFormat(3, 60);

        Debate debate = new Debate(
                debateId,
                "Moral and law are two separate matters",
                "A debate about moral and legal principles.",
                format,
                creatorId
        );

        debate.addParticipant(DebateSide.FOR, creatorId);

        // create user in database for the participant
        jdbcTemplate.update("""
                        INSERT INTO users (
                            id, username, external_id, created_at, updated_at
                        )
                        VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                        """,
                creatorId,
                "user-" + creatorId.toString().substring(0, 8),
                "test-" + creatorId
        );

        debateRepository.save(debate);

        PagedResult<Debate> result = debateRepository.findDebatesPage(0, 10, Set.of(DebateStatus.WAITING_FOR_OPPONENT));
        Debate retrievedDebate = result.content().getFirst();
        assertAll(
                () -> assertEquals(1, result.totalElements()),
                () -> assertEquals(1, result.totalPages()),
                () -> assertEquals(1, result.content().size()),
                () -> assertEquals(debateId, retrievedDebate.getId()),
                () -> assertEquals(
                        creatorId,
                        retrievedDebate.getParticipants()
                                .get(creatorId)
                                .userId()
                ),
                () -> assertEquals(format, retrievedDebate.getFormat())
        );
    }

    @Test
    void shouldReturnTrueIfDebateExistsForCreatorWithGivenStatuses() {
        UUID debateId = UUID.randomUUID();
        UUID creatorId = UUID.randomUUID();
        DebateFormat format = new DebateFormat(3, 60);

        Debate debate = new Debate(
                debateId,
                "Moral and law are two separate matters",
                "A debate about moral and legal principles.",
                format,
                creatorId
        );

        debate.addParticipant(DebateSide.FOR, creatorId);

        // create user in database for the participant
        jdbcTemplate.update("""
                        INSERT INTO users (
                            id, username, external_id, created_at, updated_at
                        )
                        VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                        """,
                creatorId,
                "user-" + creatorId.toString().substring(0, 8),
                "test-" + creatorId
        );

        debateRepository.save(debate);

        boolean exists = debateRepository.existsByParticipantIdAndStatusIn(
                creatorId,
                Set.of(debate.getStatus())
        );

        assertTrue(exists);
        assertFalse(debateRepository.existsByParticipantIdAndStatusIn(
                UUID.randomUUID(),
                Set.of(DebateStatus.ONGOING)
        ));
    }

    @Test
    void shouldReturnDebateById() {
        UUID debateId = UUID.randomUUID();
        UUID creatorId = UUID.randomUUID();
        DebateFormat format = new DebateFormat(3, 60);

        Debate debate = new Debate(
                debateId,
                "Moral and law are two separate matters",
                "A debate about moral and legal principles.",
                format,
                creatorId
        );

        debate.addParticipant(DebateSide.FOR, creatorId);

        // create user in database for the participant
        jdbcTemplate.update("""
                        INSERT INTO users (
                            id, username, external_id, created_at, updated_at
                        )
                        VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                        """,
                creatorId,
                "user-" + creatorId.toString().substring(0, 8),
                "test-" + creatorId
        );

        debateRepository.save(debate);

        var retrievedDebateOpt = debateRepository.findById(debateId);
        assertTrue(retrievedDebateOpt.isPresent());
        var retrievedDebate = retrievedDebateOpt.get();
        assertAll(
                () -> assertEquals(debateId, retrievedDebate.getId()),
                () -> assertEquals(
                        creatorId,
                        retrievedDebate.getParticipants()
                                .get(creatorId)
                                .userId()
                ),
                () -> assertEquals(format, retrievedDebate.getFormat())
        );
    }
}
