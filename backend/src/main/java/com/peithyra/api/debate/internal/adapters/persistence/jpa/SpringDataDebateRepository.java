package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import com.peithyra.api.debate.internal.domain.DebateStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataDebateRepository extends JpaRepository<DebateJpaEntity, UUID> {

    Page<DebateJpaEntity> findByStatusIn(Collection<DebateStatus> statuses, Pageable pageable);

    @Query("""
    SELECT CASE WHEN COUNT(d) > 0 THEN true ELSE false END
    FROM DebateJpaEntity d
    JOIN d.participants p
    WHERE key(p) = :userId AND d.status IN :statuses
    """)
    boolean existsByParticipantIdAndStatusIn(
            UUID userId,
            Collection<DebateStatus> statuses
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<DebateJpaEntity> findDebateJpaEntityById(UUID id);

    @Query("""
    SELECT d.id AS debateId, d.activeTurn.turnNumber AS turnNumber,
           d.activeTurn.interventionNumber AS interventionNumber,
           d.activeTurn.interventionStartedAt AS startedAt,
           d.turnTimeLimitSeconds AS turnTimeLimitSeconds
    FROM DebateJpaEntity d
    WHERE d.status = com.peithyra.api.debate.internal.domain.DebateStatus.ONGOING
    """)
    List<ActiveTurnProjection> findActiveTurns();
}
