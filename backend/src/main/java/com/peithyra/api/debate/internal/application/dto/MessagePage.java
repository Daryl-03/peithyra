package com.peithyra.api.debate.internal.application.dto;

import com.peithyra.api.debate.internal.domain.Message;
import org.jspecify.annotations.Nullable;

import java.util.List;

public record MessagePage(List<Message> messages, @Nullable MessageCursor nextCursor) {
    public MessagePage {
        messages = List.copyOf(messages);
    }
}
