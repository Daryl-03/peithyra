package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.exception.MessageNotFoundException;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import com.peithyra.api.debate.internal.application.port.out.ReactionRepository;
import com.peithyra.api.debate.internal.domain.Reaction;
import com.peithyra.api.debate.internal.domain.ReactionType;
import com.peithyra.api.debate.internal.domain.events.ReactionChanged;
import com.peithyra.api.debate.internal.domain.policy.DebateAccessPolicy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class SetReactionUseCase {
    private final DebateRepository debateRepository;
    private final MessageRepository messageRepository;
    private final ReactionRepository reactionRepository;
    private final DebateEventPublisher events;

    public SetReactionUseCase(
            DebateRepository debateRepository,
            MessageRepository messageRepository,
            ReactionRepository reactionRepository,
            DebateEventPublisher events
    ) {
        this.debateRepository = debateRepository;
        this.messageRepository = messageRepository;
        this.reactionRepository = reactionRepository;
        this.events = events;
    }

    @Transactional
    public boolean execute(UUID debateId, UUID messageId, UUID userId, ReactionType type) {
        debateRepository.findById(debateId)
                .filter(debate -> DebateAccessPolicy.canReact(debate, userId))
                .orElseThrow(() -> new DebateNotFoundException("Debate not found"));

        if (!messageRepository.existsByIdAndDebateId(messageId, debateId)) {
            throw new MessageNotFoundException("Message not found");
        }

        var change = reactionRepository.save(new Reaction(messageId, userId, type));
        change.ifPresent(value -> events.publish(new ReactionChanged(debateId, messageId, value)));
        return change.isPresent();
    }
}
