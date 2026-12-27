package com.peithyra.api.debate.adapters;

import com.peithyra.api.debate.internal.adapters.events.StompEventPublisher;
import com.peithyra.api.debate.internal.domain.ReactionChange;
import com.peithyra.api.debate.internal.domain.ReactionType;
import com.peithyra.api.debate.internal.domain.events.ReactionChanged;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

import static com.peithyra.api.debate.internal.domain.ReactionType.AGREE;
import static com.peithyra.api.debate.internal.domain.ReactionType.LOVE;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class ReactionBroadcastTest {
    static Stream<Arguments> changes() {
        return Stream.of(
                Arguments.of(new ReactionChange(null, AGREE), Map.of(AGREE, 1)),
                Arguments.of(new ReactionChange(AGREE, LOVE), Map.of(AGREE, -1, LOVE, 1)),
                Arguments.of(new ReactionChange(LOVE, null), Map.of(LOVE, -1))
        );
    }

    @ParameterizedTest
    @MethodSource("changes")
    void sendsOnlyAnonymousDeltas(ReactionChange change, Map<ReactionType, Integer> expected) {
        var template = mock(SimpMessagingTemplate.class);
        var publisher = new StompEventPublisher(template, mock(ApplicationEventPublisher.class));
        UUID debateId = UUID.randomUUID();
        UUID messageId = UUID.randomUUID();

        publisher.broadcast(new ReactionChanged(debateId, messageId, change));

        Object payload = Map.of(
                "type", "reaction_changed", "debateId", debateId, "messageId", messageId, "changes", expected);
        verify(template).convertAndSend("/topic/debates/" + debateId, payload);
    }
}
