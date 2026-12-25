package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class EndTurnUseCase {
    private final DebateRepository debateRepository;
    private final DebateEventPublisher debateEventPublisher;

    public EndTurnUseCase(DebateRepository debateRepository, DebateEventPublisher debateEventPublisher) {
        this.debateRepository = debateRepository;
        this.debateEventPublisher = debateEventPublisher;
    }

    @Transactional
    public void execute(UUID debateId, UUID userId, int turnNumber, int interventionNumber) {
        var debate = debateRepository.findByIdForUpdate(debateId)
                .orElseThrow(() -> new DebateNotFoundException("Debate not found"));

        var turnEnded = debate.endTurn(userId, turnNumber, interventionNumber, Instant.now());
        if (turnEnded) {
            debateRepository.save(debate);
            debateEventPublisher.publishAll(debate.pullDomainEvents());
        }
    }
}
