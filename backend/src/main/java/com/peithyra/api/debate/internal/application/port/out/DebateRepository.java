package com.peithyra.api.debate.internal.application.port.out;

import com.peithyra.api.debate.internal.application.dto.ActiveTurnForRecovery;
import com.peithyra.api.debate.internal.application.dto.PagedResult;
import com.peithyra.api.debate.internal.domain.Debate;
import com.peithyra.api.debate.internal.domain.DebateStatus;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface DebateRepository {
    void save(Debate debate);

    PagedResult<Debate> findDebatesPage(int page, int size, Set<DebateStatus> statuses);

    boolean existsByParticipantIdAndStatusIn(UUID creatorId, Set<DebateStatus> statuses);

    List<ActiveTurnForRecovery> findActiveTurns();

    Optional<Debate> findById(UUID debateId);

    Optional<Debate> findByIdForUpdate(UUID debateId);
}
