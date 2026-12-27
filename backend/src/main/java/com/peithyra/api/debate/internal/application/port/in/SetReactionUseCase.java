package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.ReactionAccess;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.application.port.out.ReactionRepository;
import com.peithyra.api.debate.internal.domain.Reaction;
import com.peithyra.api.debate.internal.domain.ReactionType;
import com.peithyra.api.debate.internal.domain.events.ReactionChanged;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class SetReactionUseCase {
    private final ReactionAccess access;
    private final ReactionRepository reactionRepository;
    private final DebateEventPublisher events;

    public SetReactionUseCase(
            ReactionAccess access,
            ReactionRepository reactionRepository,
            DebateEventPublisher events
    ) {
        this.access = access;
        this.reactionRepository = reactionRepository;
        this.events = events;
    }

    @Transactional
    public boolean execute(UUID debateId, UUID messageId, UUID userId, ReactionType type) {
        access.requireCanReact(debateId, messageId, userId);

        var change = reactionRepository.save(new Reaction(messageId, userId, type));
        change.ifPresent(value -> events.publish(new ReactionChanged(debateId, messageId, value)));
        return change.isPresent();
    }
}
