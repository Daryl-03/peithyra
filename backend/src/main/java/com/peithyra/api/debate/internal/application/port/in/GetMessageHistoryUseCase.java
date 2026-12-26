package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.dto.MessageCursor;
import com.peithyra.api.debate.internal.application.dto.MessagePage;
import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import com.peithyra.api.debate.internal.domain.policy.DebateAccessPolicy;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class GetMessageHistoryUseCase {
    public static final int MAX_PAGE_SIZE = 50;

    private final MessageRepository messageRepository;
    private final DebateRepository debateRepository;

    public GetMessageHistoryUseCase(MessageRepository messageRepository, DebateRepository debateRepository) {
        this.messageRepository = messageRepository;
        this.debateRepository = debateRepository;
    }

    @Transactional(readOnly = true)
    public MessagePage execute(
            UUID debateId,
            @Nullable MessageCursor cursor,
            int limit
    ) {
        if (limit < 1 || limit > MAX_PAGE_SIZE) {
            throw new IllegalArgumentException("Message limit must be between 1 and " + MAX_PAGE_SIZE);
        }

        debateRepository.findById(debateId)
                .filter(DebateAccessPolicy::canReadMessages)
                .orElseThrow(() -> new DebateNotFoundException("Debate not found"));

        var messages = messageRepository.findMessages(debateId, cursor, limit + 1);
        var lastIndex = messages.size() > limit ? limit - 1 : messages.size() - 1;
        var hasNext = messages.size() > limit;
        var nextCursor = hasNext ? new MessageCursor(messages.get(lastIndex).getCreatedAt(), messages.get(lastIndex).getId()) : null;
        return new MessagePage(messages.subList(0, Math.min(messages.size(), limit)), nextCursor);
    }
}
