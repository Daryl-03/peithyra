package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class LeaveDebateUseCase {
    private final DebateRepository debateRepository;
    private final DebateEventPublisher events;

    public LeaveDebateUseCase(DebateRepository debateRepository, DebateEventPublisher events) {
        this.debateRepository = debateRepository;
        this.events = events;
    }

    @Transactional
    public void execute(UUID debateId, UUID userId) {
        var debate = debateRepository.findByIdForUpdate(debateId)
                .orElseThrow(() -> new DebateNotFoundException("Debate not found"));

        if (debate.getCreatorId().equals(userId)) {
            debate.cancel(userId);
        } else {
            debate.removeParticipant(userId);
        }

        debateRepository.save(debate);
        events.publishAll(debate.pullDomainEvents());
    }
}
