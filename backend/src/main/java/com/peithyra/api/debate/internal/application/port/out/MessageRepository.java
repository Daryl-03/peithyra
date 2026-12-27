package com.peithyra.api.debate.internal.application.port.out;

import com.peithyra.api.debate.internal.application.dto.MessageCursor;
import com.peithyra.api.debate.internal.domain.Message;
import org.jspecify.annotations.Nullable;

import java.util.List;
import java.util.UUID;

public interface MessageRepository {
    void save(Message message);

    boolean existsByIdAndDebateId(UUID messageId, UUID debateId);

    /**
     * Returns messages in descending (createdAt, id) order, strictly before the cursor.
     * A null cursor starts at the newest message.
     */
    List<Message> findMessages(UUID debateId, @Nullable MessageCursor cursor, int limit);
}
