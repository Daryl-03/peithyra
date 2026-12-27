package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.dto.ActiveTurnForRecovery;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class FindActiveTurnsUseCase {
    private final DebateRepository debateRepository;

    public FindActiveTurnsUseCase(DebateRepository debateRepository) {
        this.debateRepository = debateRepository;
    }

    public List<ActiveTurnForRecovery> execute() {
        return debateRepository.findActiveTurns();
    }
}
