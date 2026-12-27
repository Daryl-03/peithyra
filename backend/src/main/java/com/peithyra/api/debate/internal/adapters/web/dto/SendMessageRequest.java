package com.peithyra.api.debate.internal.adapters.web.dto;

import com.peithyra.api.debate.internal.domain.Message;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SendMessageRequest(
        @NotBlank @Size(min = 1, max = Message.MAX_CONTENT_LENGTH) String content
) {
    public SendMessageRequest {
        if (content != null) {
            content = content.strip();
        }
    }
}
