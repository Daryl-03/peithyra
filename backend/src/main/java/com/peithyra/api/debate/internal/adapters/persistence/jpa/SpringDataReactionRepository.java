package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import org.jspecify.annotations.Nullable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface SpringDataReactionRepository extends JpaRepository<ReactionJpaEntity, ReactionId> {
    // PostgreSQL 18 RETURNING produces a result set, so these queries omit @Modifying.
    @Query(value = """
            insert into reactions (message_id, user_id, type)
            values (:messageId, :userId, :type)
            on conflict (message_id, user_id) do update
            set type = excluded.type
            where reactions.type is distinct from excluded.type
            returning old.type as "oldType", new.type as "newType"
            """, nativeQuery = true)
    Optional<ReactionChangeProjection> upsert(UUID messageId, UUID userId, String type);

    @Query(value = """
            delete from reactions
            where message_id = :messageId and user_id = :userId
            returning old.type as "oldType", new.type as "newType"
            """, nativeQuery = true)
    Optional<ReactionChangeProjection> deleteReaction(UUID messageId, UUID userId);

    @Query(value = """
            select message_id as "messageId", type,
                   count(*) as "reactionCount",
                   count(*) filter (where user_id = :userId) > 0 as "isMine"
            from reactions
            where message_id in (:messageIds)
            group by message_id, type
            """, nativeQuery = true)
    List<ReactionCountProjection> countByMessageAndType(Set<UUID> messageIds, @Nullable UUID userId);
}
