package com.peithyra.api.debate.internal.application.port.in;

import com.peithyra.api.debate.internal.application.dto.DebateSummary;
import com.peithyra.api.debate.internal.application.dto.ListDebateCommand;
import com.peithyra.api.debate.internal.application.dto.PagedResult;
import com.peithyra.api.debate.internal.application.dto.ParticipantSummary;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.application.port.out.UserPort;
import com.peithyra.api.debate.internal.domain.Debate;
import com.peithyra.api.debate.internal.domain.policy.DebateAccessPolicy;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ListDebatesUseCase {
    private final DebateRepository debateRepository;
    private final UserPort userPort;

    public ListDebatesUseCase(DebateRepository debateRepository, UserPort userPort) {
        this.debateRepository = debateRepository;
        this.userPort = userPort;
    }

    public PagedResult<DebateSummary> execute(ListDebateCommand command) {
        PagedResult<Debate> debatesPage = debateRepository.findDebatesPage(
                command.page(), command.size(), DebateAccessPolicy.getViewableStatuses());

        if (debatesPage.content().isEmpty()) {
            return new PagedResult<>(List.of(), debatesPage.page(), debatesPage.size(),
                    debatesPage.totalElements(), debatesPage.totalPages());
        }

        var participantsIds = debatesPage.content().stream()
                .flatMap(debate -> debate.getParticipants().keySet().stream())
                .collect(Collectors.toSet());

        Map<UUID, String> participantUsernames = userPort.findUsernamesByIds(participantsIds);

        return new PagedResult<>(
                debatesPage.content().stream()
                        .map(debate -> new DebateSummary(
                                debate.getId(),
                                debate.getProposition(),
                                debate.getStatus(),
                                debate.getCreatorId(),
                                debate.getCreatedAt(),
                                debate.getFormat().numberOfTurns(),
                                debate.getActiveTurn() == null ? null : debate.getActiveTurn().turnNumber(),
                                debate.getParticipants().values().stream()
                                        .map(participant -> new ParticipantSummary(
                                                participant.userId(),
                                                participantUsernames.getOrDefault(participant.userId(), "unknown"),
                                                participant.side()
                                        ))
                                        .toList()
                        ))
                        .toList(),
                debatesPage.page(),
                debatesPage.size(),
                debatesPage.totalElements(),
                debatesPage.totalPages()
        );
    }
}
