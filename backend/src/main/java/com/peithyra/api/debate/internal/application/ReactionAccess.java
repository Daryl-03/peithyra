package com.peithyra.api.debate.internal.application;

import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.exception.MessageNotFoundException;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import com.peithyra.api.debate.internal.domain.policy.DebateAccessPolicy;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class ReactionAccess {
    private final DebateRepository debates;
    private final MessageRepository messages;

    public ReactionAccess(DebateRepository debates, MessageRepository messages) {
        this.debates = debates;
        this.messages = messages;
    }

    public void requireCanReact(UUID debateId, UUID messageId, UUID userId) {
        debates.findById(debateId)
                .filter(debate -> DebateAccessPolicy.canReact(debate, userId))
                .orElseThrow(() -> new DebateNotFoundException("Debate not found"));

        if (!messages.existsByIdAndDebateId(messageId, debateId)) {
            throw new MessageNotFoundException("Message not found");
        }
    }
}
