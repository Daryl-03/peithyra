package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.dto.events.ActiveTurnChanged;
import com.peithyra.api.debate.internal.application.dto.events.DebateStatusChanged;
import com.peithyra.api.debate.internal.application.dto.events.ParticipantReadyChanged;
import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class SetParticipantReadyUseCase {
    private final DebateRepository debateRepository;
    private final DebateEventPublisher debateEventPublisher;

    public SetParticipantReadyUseCase(DebateRepository debateRepository, DebateEventPublisher debateEventPublisher) {
        this.debateRepository = debateRepository;
        this.debateEventPublisher = debateEventPublisher;
    }

    @Transactional
    public void execute(UUID debateId, UUID userId, boolean ready) {
        var debate = debateRepository.findByIdForUpdate(debateId)
                .orElseThrow(() -> new DebateNotFoundException("Debate not found"));
        debate.setParticipantReady(userId, ready);
        debateRepository.save(debate);

        var event = new ParticipantReadyChanged(debateId, userId, ready);
        debateEventPublisher.publish(event);

        if(debate.getStatus() == DebateStatus.ONGOING) {
            var ongoingEvent = new DebateStatusChanged(debateId, DebateStatus.ONGOING, debate.getStartedAt());
            debateEventPublisher.publish(ongoingEvent);
            var activeTurnEvent = ActiveTurnChanged.from(debate.getActiveTurn());
            debateEventPublisher.publish(activeTurnEvent);
        }
    }
}
