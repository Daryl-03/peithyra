package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import org.jspecify.annotations.Nullable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Set;
import java.util.UUID;

public interface SpringDataReactionRepository extends JpaRepository<ReactionJpaEntity, ReactionId> {
    @Modifying
    @Query(value = """
            insert into reactions (message_id, user_id, type)
            values (:messageId, :userId, :type)
            on conflict (message_id, user_id) do update
            set type = excluded.type
            where reactions.type is distinct from excluded.type
            """, nativeQuery = true)
    int upsert(UUID messageId, UUID userId, String type);

    @Modifying
    @Query("delete from ReactionJpaEntity r where r.id = :id")
    int deleteReaction(ReactionId id);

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
