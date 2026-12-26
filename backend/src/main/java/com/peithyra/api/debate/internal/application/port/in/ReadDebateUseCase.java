package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.dto.ActiveTurnDetails;
import com.peithyra.api.debate.internal.application.dto.DebateDetails;
import com.peithyra.api.debate.internal.application.dto.ParticipantDetails;
import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.application.port.out.UserPort;
import com.peithyra.api.debate.internal.domain.policy.DebateAccessPolicy;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class ReadDebateUseCase {
    private final DebateRepository debateRepository;
    private final UserPort userPort;

    public ReadDebateUseCase(DebateRepository debateRepository, UserPort userPort) {
        this.debateRepository = debateRepository;
        this.userPort = userPort;
    }

    public DebateDetails execute(UUID debateId) {
        var debate = debateRepository.findById(debateId)
                .filter(DebateAccessPolicy::canView)
                .orElseThrow(() -> new DebateNotFoundException("Debate not found"));

        var participants = debate.getParticipants();
        var participantUsernames = userPort.findUsernamesByIds(participants.keySet());
        var turn = debate.getActiveTurn();

        return new DebateDetails(
                debate.getId(),
                debate.getProposition(),
                debate.getDescription(),
                debate.getStatus(),
                debate.getFormat(),
                debate.getCreatorId(),
                debate.getCreatedAt(),
                turn == null ? null : new ActiveTurnDetails(
                        turn.turnNumber(), turn.interventionNumber(), turn.startedAt()
                ),
                participants.values().stream()
                        .map(participant -> new ParticipantDetails(
                                participant.userId(),
                                participantUsernames.getOrDefault(participant.userId(), "unknown"),
                                participant.side(),
                                participant.isReady()
                        ))
                        .toList()
        );
    }
}
