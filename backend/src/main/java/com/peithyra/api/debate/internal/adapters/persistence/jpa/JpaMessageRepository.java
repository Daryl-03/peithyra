package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import com.peithyra.api.debate.internal.application.dto.MessageCursor;
import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import com.peithyra.api.debate.internal.domain.Message;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Repository
public class JpaMessageRepository implements MessageRepository {
    private final SpringDataMessageRepository repository;

    public JpaMessageRepository(SpringDataMessageRepository repository) {
        this.repository = repository;
    }

    @Override
    public void save(Message message) {
        repository.save(MessageJpaEntity.fromDomain(message));
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsByIdAndDebateId(UUID messageId, UUID debateId) {
        return repository.existsByIdAndDebateId(messageId, debateId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Message> findMessages(UUID debateId, @Nullable MessageCursor cursor, int limit) {
        if (limit < 1) {
            throw new IllegalArgumentException("Message limit must be positive");
        }
        var maxResults = Limit.of(limit);
        var messages = cursor == null
                ? repository.findByDebateIdOrderByCreatedAtDescIdDesc(debateId, maxResults)
                : repository.findPreviousMessages(debateId, cursor.createdAt(), cursor.id(), maxResults);
        return messages.stream().map(MessageJpaEntity::toDomain).toList();
    }
}
