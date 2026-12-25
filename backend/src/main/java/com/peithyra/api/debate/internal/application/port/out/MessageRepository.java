package com.peithyra.api.debate.internal.application.port.out;

import com.peithyra.api.debate.internal.domain.Message;

public interface MessageRepository {
    void save(Message message);
}
