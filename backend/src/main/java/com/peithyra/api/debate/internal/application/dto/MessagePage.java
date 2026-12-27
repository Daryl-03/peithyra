package com.peithyra.api.debate.internal.application.dto;

import org.jspecify.annotations.Nullable;

import java.util.List;

public record MessagePage(List<MessageDetails> messages, @Nullable MessageCursor nextCursor) {
    public MessagePage {
        messages = List.copyOf(messages);
    }
}
