package com.peithyra.api.debate.application;

import com.peithyra.api.debate.internal.application.ReactionAccess;
import com.peithyra.api.debate.internal.application.exception.MessageNotFoundException;
import com.peithyra.api.debate.internal.application.port.in.SetReactionUseCase;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import com.peithyra.api.debate.internal.application.port.out.ReactionRepository;
import com.peithyra.api.debate.internal.domain.Debate;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import com.peithyra.api.debate.internal.domain.Reaction;
import com.peithyra.api.debate.internal.domain.ReactionChange;
import com.peithyra.api.debate.internal.domain.ReactionType;
import com.peithyra.api.debate.internal.domain.events.ReactionChanged;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SetReactionUseCaseTest {
    private final DebateRepository debates = mock(DebateRepository.class);
    private final MessageRepository messages = mock(MessageRepository.class);
    private final ReactionRepository reactions = mock(ReactionRepository.class);
    private final DebateEventPublisher events = mock(DebateEventPublisher.class);
    private final SetReactionUseCase useCase = new SetReactionUseCase(new ReactionAccess(debates, messages), reactions, events);
    private final UUID debateId = UUID.randomUUID();
    private final UUID messageId = UUID.randomUUID();
    private final UUID userId = UUID.randomUUID();

    @BeforeEach
    void givenOngoingDebate() {
        var debate = mock(Debate.class);
        when(debate.getStatus()).thenReturn(DebateStatus.ONGOING);
        when(debates.findById(debateId)).thenReturn(Optional.of(debate));
    }

    @Test
    void publishesOnlyEffectiveChanges() {
        when(messages.existsByIdAndDebateId(messageId, debateId)).thenReturn(true);
        var change = new ReactionChange(ReactionType.AGREE, ReactionType.LOVE);
        when(reactions.save(new Reaction(messageId, userId, ReactionType.LOVE)))
                .thenReturn(Optional.of(change)).thenReturn(Optional.empty());

        assertTrue(useCase.execute(debateId, messageId, userId, ReactionType.LOVE));
        verify(events).publish(new ReactionChanged(debateId, messageId, change));
        assertFalse(useCase.execute(debateId, messageId, userId, ReactionType.LOVE));
        verifyNoMoreInteractions(events);
    }

    @Test
    void rejectsMessagesOutsideTheDebateBeforeWriting() {
        when(messages.existsByIdAndDebateId(messageId, debateId)).thenReturn(false);
        assertThrows(MessageNotFoundException.class,
                () -> useCase.execute(debateId, messageId, userId, ReactionType.LOVE));
        verifyNoInteractions(reactions, events);
    }
}
