package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface SpringDataMessageRepository extends JpaRepository<MessageJpaEntity, UUID> {

    boolean existsByIdAndDebateId(UUID messageId, UUID debateId);

    @Query("""
    SELECT m
    FROM MessageJpaEntity m
    WHERE m.debateId = :debateId AND (m.createdAt < :createdAt OR (m.createdAt = :createdAt AND m.id < :id))
    ORDER BY m.createdAt DESC, m.id DESC
    """)
    List<MessageJpaEntity> findPreviousMessages(
            UUID debateId,
            Instant createdAt,
            UUID id,
            Limit limit
    );

    List<MessageJpaEntity> findByDebateIdOrderByCreatedAtDescIdDesc(UUID debateId, Limit limit);
}
