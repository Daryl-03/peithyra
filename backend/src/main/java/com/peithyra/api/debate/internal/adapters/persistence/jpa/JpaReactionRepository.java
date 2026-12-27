package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import com.peithyra.api.debate.internal.application.dto.ReactionSummary;
import com.peithyra.api.debate.internal.application.port.out.ReactionRepository;
import com.peithyra.api.debate.internal.domain.Reaction;
import com.peithyra.api.debate.internal.domain.ReactionChange;
import com.peithyra.api.debate.internal.domain.ReactionType;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Repository
@Transactional
public class JpaReactionRepository implements ReactionRepository {
    private final SpringDataReactionRepository repository;

    public JpaReactionRepository(SpringDataReactionRepository repository) {
        this.repository = repository;
    }

    @Override
    public Optional<ReactionChange> save(Reaction reaction) {
        return repository.upsert(reaction.messageId(), reaction.userId(), reaction.type().name())
                .map(JpaReactionRepository::toChange);
    }

    @Override
    public Optional<ReactionChange> delete(UUID messageId, UUID userId) {
        return repository.deleteReaction(messageId, userId).map(JpaReactionRepository::toChange);
    }

    private static ReactionChange toChange(ReactionChangeProjection row) {
        return new ReactionChange(row.getOldType(), row.getNewType());
    }

    @Override
    @Transactional(readOnly = true)
    public Map<UUID, ReactionSummary> findSummariesByMessageIds(Set<UUID> messageIds, @Nullable UUID userId) {
        if (messageIds.isEmpty()) {
            return Map.of();
        }

        var summaries = repository.countByMessageAndType(messageIds, userId).stream()
                .collect(Collectors.groupingBy(
                        ReactionCountProjection::getMessageId,
                        HashMap::new,
                        Collectors.collectingAndThen(Collectors.toList(), JpaReactionRepository::toReactionSummary)
                ));
        messageIds.forEach(id -> summaries.putIfAbsent(id, ReactionSummary.EMPTY));
        return Map.copyOf(summaries);
    }

    private static ReactionSummary toReactionSummary(List<ReactionCountProjection> rows) {
        var counts = new EnumMap<ReactionType, Long>(ReactionType.class);
        ReactionType myReaction = null;
        for (var row : rows) {
            var type = row.getType();
            counts.put(type, row.getReactionCount());
            if (row.getIsMine()) {
                myReaction = type;
            }
        }
        return new ReactionSummary(counts, myReaction);
    }
}
