package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.dto.MessageCursor;
import com.peithyra.api.debate.internal.application.dto.MessageDetails;
import com.peithyra.api.debate.internal.application.dto.MessagePage;
import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import com.peithyra.api.debate.internal.application.port.out.ReactionRepository;
import com.peithyra.api.debate.internal.domain.Message;
import com.peithyra.api.debate.internal.domain.policy.DebateAccessPolicy;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class GetMessageHistoryUseCase {
    public static final int MAX_PAGE_SIZE = 50;

    private final MessageRepository messageRepository;
    private final DebateRepository debateRepository;
    private final ReactionRepository reactionRepository;

    public GetMessageHistoryUseCase(
            MessageRepository messageRepository,
            DebateRepository debateRepository,
            ReactionRepository reactionRepository
    ) {
        this.messageRepository = messageRepository;
        this.debateRepository = debateRepository;
        this.reactionRepository = reactionRepository;
    }

    @Transactional(readOnly = true)
    public MessagePage execute(
            UUID debateId,
            @Nullable MessageCursor cursor,
            int limit,
            @Nullable UUID viewerId
    ) {
        if (limit < 1 || limit > MAX_PAGE_SIZE) {
            throw new IllegalArgumentException("Message limit must be between 1 and " + MAX_PAGE_SIZE);
        }

        debateRepository.findById(debateId)
                .filter(DebateAccessPolicy::canReadMessages)
                .orElseThrow(() -> new DebateNotFoundException("Debate not found"));

        var messages = messageRepository.findMessages(debateId, cursor, limit + 1);
        if (messages.isEmpty()) {
            return new MessagePage(List.of(), null);
        }

        var page = messages.subList(0, Math.min(messages.size(), limit));
        var last = page.getLast();
        var nextCursor = messages.size() > limit ? new MessageCursor(last.getCreatedAt(), last.getId()) : null;

        var messageIds = page.stream().map(Message::getId).collect(Collectors.toSet());
        var summaries = reactionRepository.findSummariesByMessageIds(messageIds, viewerId);
        var details = page.stream()
                .map(message -> MessageDetails.from(message, summaries.get(message.getId())))
                .toList();
        return new MessagePage(details, nextCursor);
    }
}
