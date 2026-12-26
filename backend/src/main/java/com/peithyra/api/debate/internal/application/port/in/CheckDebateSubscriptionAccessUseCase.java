package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.api.DebateSubscriptionAccess;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.domain.policy.DebateAccessPolicy;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class CheckDebateSubscriptionAccessUseCase implements DebateSubscriptionAccess {
    private final DebateRepository debateRepository;

    public CheckDebateSubscriptionAccessUseCase(DebateRepository debateRepository) {
        this.debateRepository = debateRepository;
    }

    @Override
    public boolean canSubscribeToDebate(UUID debateId) {
        if (debateId == null) {
            return false;
        }
        return debateRepository.findById(debateId)
                .map(DebateAccessPolicy::canSubscribe)
                .orElse(false);
    }
}
