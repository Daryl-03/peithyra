package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class SendMessageUseCase {
    private final MessageRepository messageRepository;
    private final DebateRepository debateRepository;
    private final DebateEventPublisher debateEventPublisher;

    public SendMessageUseCase(DebateRepository debateRepository, MessageRepository messageRepository, DebateEventPublisher debateEventPublisher) {
        this.debateRepository = debateRepository;
        this.messageRepository = messageRepository;
        this.debateEventPublisher = debateEventPublisher;
    }

    @Transactional
    public void execute(String content, UUID userId, UUID debateId) {
        var debate = debateRepository.findByIdForUpdate(debateId)
                .orElseThrow(() -> new DebateNotFoundException("Debate not found"));
        var message = debate.sendMessage(userId, content, Instant.now());
        messageRepository.save(message);
        debateRepository.save(debate);
        debateEventPublisher.publishAll(debate.pullDomainEvents());
    }
}
