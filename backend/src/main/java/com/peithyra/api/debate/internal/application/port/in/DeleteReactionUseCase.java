package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.ReactionAccess;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.application.port.out.ReactionRepository;
import com.peithyra.api.debate.internal.domain.events.ReactionChanged;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class DeleteReactionUseCase {
    private final ReactionAccess access;
    private final ReactionRepository reactionRepository;
    private final DebateEventPublisher events;

    public DeleteReactionUseCase(ReactionAccess access, ReactionRepository reactionRepository, DebateEventPublisher events) {
        this.access = access;
        this.reactionRepository = reactionRepository;
        this.events = events;
    }

    @Transactional
    public boolean execute(UUID debateId, UUID messageId, UUID userId) {
        access.requireCanReact(debateId, messageId, userId);

        var change = reactionRepository.delete(messageId, userId);
        change.ifPresent(value -> events.publish(new ReactionChanged(debateId, messageId, value)));
        return change.isPresent();
    }
}
