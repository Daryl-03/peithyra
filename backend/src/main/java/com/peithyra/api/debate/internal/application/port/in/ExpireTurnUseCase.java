package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class ExpireTurnUseCase {
    private final DebateRepository debateRepository;
    private final DebateEventPublisher debateEventPublisher;

    public ExpireTurnUseCase(DebateRepository debateRepository, DebateEventPublisher debateEventPublisher) {
        this.debateRepository = debateRepository;
        this.debateEventPublisher = debateEventPublisher;
    }

    @Transactional
    public void execute(UUID debateId, int expectedTurnNumber, int expectedInterventionNumber) {
        var debate = debateRepository.findByIdForUpdate(debateId)
                .orElseThrow(() -> new DebateNotFoundException("Debate not found"));

        if (debate.expireTurn(expectedTurnNumber, expectedInterventionNumber, Instant.now())) {
            debateRepository.save(debate);
            debateEventPublisher.publishAll(debate.pullDomainEvents());
        }
    }
}
