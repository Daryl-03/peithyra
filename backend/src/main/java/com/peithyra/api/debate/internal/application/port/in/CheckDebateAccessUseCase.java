package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.api.DebateAccess;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class CheckDebateAccessUseCase implements DebateAccess {
    private final DebateRepository debateRepository;

    public CheckDebateAccessUseCase(DebateRepository debateRepository) {
        this.debateRepository = debateRepository;
    }

    @Override
    public boolean canAccessDebate(UUID debateId, UUID userId) {
        if (debateId == null || userId == null) {
            return false;
        }
        var debate = debateRepository.findById(debateId);
        if (debate.isEmpty()) {
            return false;
        }
        var debateEntity = debate.get();

        if(debateEntity.getStatus() == DebateStatus.CANCELED || debateEntity.getStatus() == DebateStatus.DONE) {
            return false;
        }

        if (debateEntity.getStatus() == DebateStatus.ONGOING) {
            return true;
        }

        return debateEntity.getParticipants().stream().anyMatch(participant -> participant.userId().equals(userId));
    }
}
