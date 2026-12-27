package com.peithyra.api.debate.support;

import com.peithyra.api.debate.internal.application.dto.ActiveTurnForRecovery;
import com.peithyra.api.debate.internal.application.dto.PagedResult;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.domain.Debate;
import com.peithyra.api.debate.internal.domain.DebateStatus;

import java.util.List;
import java.util.Optional;
import java.util.Comparator;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public class InMemoryDebateRepository implements DebateRepository {

    private final ConcurrentHashMap<UUID, Debate> debates = new ConcurrentHashMap<>();

    @Override
    public void save(Debate debate) {
        debates.put(debate.getId(), copy(debate));
    }

    @Override
    public PagedResult<Debate> findDebatesPage(int page, int size, Set<DebateStatus> statuses) {
        if (page < 0 || size < 1) {
            throw new IllegalArgumentException("Page must be non-negative and size must be positive");
        }
        var orderedDebates = debates.values().stream()
                .filter(debate -> statuses.contains(debate.getStatus()))
                .sorted(Comparator.comparing(Debate::getId))
                .toList();
        return new PagedResult<>(
                orderedDebates.stream().skip((long) page * size).limit(size)
                        .map(InMemoryDebateRepository::copy).toList(),
                page,
                size,
                orderedDebates.size(),
                (int) ((orderedDebates.size() + (long) size - 1) / size)
        );
    }

    @Override
    public List<ActiveTurnForRecovery> findActiveTurns() {
        return debates.values().stream()
                .filter(debate -> debate.getStatus() == DebateStatus.ONGOING)
                .map(debate -> {
                    var turn = debate.getActiveTurn();
                    return new ActiveTurnForRecovery(
                            debate.getId(),
                            turn.turnNumber(),
                            turn.interventionNumber(),
                            turn.startedAt(),
                            debate.getFormat().turnTimeLimitSeconds()
                    );
                })
                .toList();
    }

    @Override
    public boolean existsByParticipantIdAndStatusIn(UUID creatorId, Set<DebateStatus> statuses) {
        return debates.values().stream()
                .anyMatch(debate -> debate.getParticipants().containsKey(creatorId) &&
                        statuses.contains(debate.getStatus()));
    }

    @Override
    public Optional<Debate> findById(UUID debateId) {
        return Optional.ofNullable(debates.get(debateId)).map(InMemoryDebateRepository::copy);
    }

    @Override
    public Optional<Debate> findByIdForUpdate(UUID debateId) {
        // This fake does not simulate database locks or transactions.
        return findById(debateId);
    }

    // Keep stored state isolated: changes become visible only through save().
    private static Debate copy(Debate debate) {
        return new Debate.ReconstructBuilder(
                debate.getId(), debate.getProposition(), debate.getDescription(),
                debate.getCreatedAt(), debate.getCreatorId())
                .withStatus(debate.getStatus())
                .withParticipants(debate.getParticipants())
                .withUpdatedAt(debate.getUpdatedAt())
                .withStartedAt(debate.getStartedAt())
                .withEndedAt(debate.getEndedAt())
                .withFormat(debate.getFormat())
                .withActiveTurn(debate.getActiveTurn())
                .build();
    }
}
