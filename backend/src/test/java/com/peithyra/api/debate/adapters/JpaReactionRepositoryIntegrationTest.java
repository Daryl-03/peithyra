package com.peithyra.api.debate.adapters;

import com.peithyra.api.TestcontainersConfiguration;
import com.peithyra.api.debate.internal.application.dto.ReactionSummary;
import com.peithyra.api.debate.internal.application.port.out.ReactionRepository;
import com.peithyra.api.debate.internal.domain.Reaction;
import com.peithyra.api.debate.internal.domain.ReactionChange;
import com.peithyra.api.debate.internal.domain.ReactionType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Transactional
class JpaReactionRepositoryIntegrationTest {
    @Autowired
    private ReactionRepository reactions;

    @Autowired
    private JdbcTemplate jdbc;

    private final UUID messageId = UUID.randomUUID();
    private final UUID otherMessageId = UUID.randomUUID();
    private final UUID spectatorId = UUID.randomUUID();
    private final UUID otherSpectatorId = UUID.randomUUID();

    @BeforeEach
    void setUpMessagesAndSpectators() {
        UUID authorId = UUID.randomUUID();
        UUID debateId = UUID.randomUUID();
        for (UUID userId : new UUID[]{authorId, spectatorId, otherSpectatorId}) {
            jdbc.update("insert into users (id, external_id, created_at, updated_at) values (?, ?, now(), now())",
                    userId, userId.toString());
        }
        jdbc.update("""
                insert into debates (id, creator_id, proposition, status, created_at, updated_at,
                                     turn_time_limit_seconds, number_of_turns)
                values (?, ?, 'Test debate', 'DONE', now(), now(), 60, 3)
                """, debateId, authorId);
        jdbc.update("insert into debate_participants (debate_id, user_id, side, joined_at) values (?, ?, 'FOR', now())",
                debateId, authorId);
        for (UUID id : new UUID[]{messageId, otherMessageId}) {
            jdbc.update("""
                    insert into messages (id, debate_id, participant_id, content, created_at)
                    values (?, ?, ?, 'Test message', now())
                    """, id, debateId, authorId);
        }
    }

    @ParameterizedTest
    @EnumSource(ReactionType.class)
    void shouldStoreEachReactionTypeOnlyOnce(ReactionType type) {
        var reaction = new Reaction(messageId, spectatorId, type);
        assertTrue(storedTypes(messageId, spectatorId).isEmpty());
        assertEquals(new ReactionChange(null, type), reactions.save(reaction).orElseThrow());
        assertTrue(reactions.save(reaction).isEmpty());
        assertStored(reaction);
        assertEquals(new ReactionSummary(Map.of(type, 1L), type),
                reactions.findSummariesByMessageIds(Set.of(messageId), spectatorId).get(messageId));
    }

    @Test
    void shouldGroupCountsByMessageAndIdentifyOnlyTheViewersReaction() {
        reactions.save(new Reaction(messageId, spectatorId, ReactionType.LOVE));
        reactions.save(new Reaction(messageId, otherSpectatorId, ReactionType.AGREE));
        reactions.save(new Reaction(otherMessageId, spectatorId, ReactionType.AGREE));
        reactions.save(new Reaction(otherMessageId, otherSpectatorId, ReactionType.AGREE));
        var ids = Set.of(messageId, otherMessageId);
        var firstCounts = Map.of(ReactionType.LOVE, 1L, ReactionType.AGREE, 1L);
        var secondCounts = Map.of(ReactionType.AGREE, 2L);

        assertEquals(Map.of(
                messageId, new ReactionSummary(firstCounts, ReactionType.LOVE),
                otherMessageId, new ReactionSummary(secondCounts, ReactionType.AGREE)
        ), reactions.findSummariesByMessageIds(ids, spectatorId));
        assertEquals(Map.of(
                messageId, new ReactionSummary(firstCounts, null),
                otherMessageId, new ReactionSummary(secondCounts, null)
        ), reactions.findSummariesByMessageIds(ids, null));
    }

    @Test
    void shouldIncludeEmptySummariesAndExcludeMessagesOutsideThePage() {
        reactions.save(new Reaction(messageId, otherSpectatorId, ReactionType.LOVE));
        var empty = new ReactionSummary(Map.of(), null);
        assertEquals(Map.of(
                messageId, new ReactionSummary(Map.of(ReactionType.LOVE, 1L), null),
                otherMessageId, empty
        ), reactions.findSummariesByMessageIds(Set.of(messageId, otherMessageId), spectatorId));
        assertEquals(Map.of(otherMessageId, empty),
                reactions.findSummariesByMessageIds(Set.of(otherMessageId), spectatorId));
        assertTrue(reactions.findSummariesByMessageIds(Set.of(), null).isEmpty());
    }

    @Test
    void shouldReplaceExistingReaction() {
        var original = new Reaction(messageId, spectatorId, ReactionType.AGREE);
        var replacement = new Reaction(messageId, spectatorId, ReactionType.GOOD_POINT);
        reactions.save(original);
        assertStored(original);
        assertEquals(new ReactionChange(original.type(), replacement.type()), reactions.save(replacement).orElseThrow());
        assertStored(replacement);
        assertTrue(reactions.save(replacement).isEmpty());
    }

    @Test
    void shouldDeleteOnlyTheRequestedPairAndIgnoreRepeatedDeletes() {
        var otherUser = new Reaction(messageId, otherSpectatorId, ReactionType.AGREE);
        var otherMessage = new Reaction(otherMessageId, spectatorId, ReactionType.LOVE);
        reactions.save(otherUser);
        reactions.save(otherMessage);
        reactions.save(new Reaction(messageId, spectatorId, ReactionType.DISAGREE));

        assertEquals(new ReactionChange(ReactionType.DISAGREE, null),
                reactions.delete(messageId, spectatorId).orElseThrow());
        assertTrue(reactions.delete(messageId, spectatorId).isEmpty());
        assertTrue(storedTypes(messageId, spectatorId).isEmpty());
        assertStored(otherUser);
        assertStored(otherMessage);
    }

    private void assertStored(Reaction expected) {
        assertEquals(List.of(expected.type().name()), storedTypes(expected.messageId(), expected.userId()));
    }

    private List<String> storedTypes(UUID messageId, UUID userId) {
        return jdbc.queryForList("select type from reactions where message_id = ? and user_id = ?",
                String.class, messageId, userId);
    }
}
