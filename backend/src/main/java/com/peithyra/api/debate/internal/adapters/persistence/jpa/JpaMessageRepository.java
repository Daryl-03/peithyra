package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import com.peithyra.api.debate.internal.domain.Message;
import org.springframework.stereotype.Repository;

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
}
