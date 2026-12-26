package com.peithyra.api.debate.adapters;

import com.peithyra.api.debate.internal.adapters.web.DebateMessageController;
import com.peithyra.api.debate.internal.application.dto.MessageCursor;
import com.peithyra.api.debate.internal.application.dto.ReactionSummary;
import com.peithyra.api.debate.internal.application.port.in.GetMessageHistoryUseCase;
import com.peithyra.api.debate.internal.application.port.in.SendMessageUseCase;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import com.peithyra.api.debate.internal.application.port.out.ReactionRepository;
import com.peithyra.api.debate.internal.domain.Debate;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import com.peithyra.api.debate.internal.domain.Message;
import com.peithyra.api.debate.internal.domain.ReactionType;
import com.peithyra.api.debate.internal.domain.exceptions.NotParticipantTurnException;
import com.peithyra.api.config.internal.security.SecurityConfig;
import com.peithyra.api.identity.GetUserUseCase;
import com.peithyra.api.identity.UserView;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.hamcrest.Matchers.nullValue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = DebateMessageController.class)
@Import({SecurityConfig.class, GetMessageHistoryUseCase.class})
@ActiveProfiles("test")
public class DebateMessageControllerTest {

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @MockitoBean
    private GetUserUseCase getUserUseCase;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DebateRepository debates;

    @MockitoBean
    private MessageRepository messages;

    @MockitoBean
    private ReactionRepository reactions;

    @MockitoBean
    private SendMessageUseCase sendMessageUseCase;

    @Test
    void shouldLoadReactionsOnlyForReturnedMessagesAsCurrentViewer() throws Exception {
        UUID viewer = givenCurrentUser();
        UUID debateId = givenDebate(DebateStatus.ONGOING);
        UUID author = UUID.randomUUID();
        Instant now = Instant.parse("2026-01-01T12:00:00Z");
        var first = new Message("First", author, debateId, now);
        var last = new Message("Last", author, debateId, now.minusSeconds(1));
        var extra = new Message("Older", author, debateId, now.minusSeconds(2));
        when(messages.findMessages(debateId, null, 3)).thenReturn(List.of(first, last, extra));
        var ids = Set.of(first.getId(), last.getId());
        when(reactions.findSummariesByMessageIds(ids, viewer)).thenReturn(Map.of(
                first.getId(), new ReactionSummary(Map.of(ReactionType.LOVE, 2L), ReactionType.LOVE),
                last.getId(), ReactionSummary.EMPTY
        ));

        mockMvc.perform(get("/api/debates/{debateId}/messages", debateId)
                        .param("limit", "2")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.messages.length()").value(2))
                .andExpect(jsonPath("$.messages[0].id").value(first.getId().toString()))
                .andExpect(jsonPath("$.messages[0].content").value("First"))
                .andExpect(jsonPath("$.messages[0].userId").value(author.toString()))
                .andExpect(jsonPath("$.messages[0].debateId").value(debateId.toString()))
                .andExpect(jsonPath("$.messages[0].createdAt").value(now.toString()))
                .andExpect(jsonPath("$.messages[0].reactions.counts.LOVE").value(2))
                .andExpect(jsonPath("$.messages[0].reactions.myReaction").value("LOVE"))
                .andExpect(jsonPath("$.messages[1].reactions.counts").isEmpty())
                .andExpect(jsonPath("$.messages[1].reactions.myReaction").value(nullValue()))
                .andExpect(jsonPath("$.nextCursor.id").value(last.getId().toString()))
                .andExpect(jsonPath("$.nextCursor.createdAt").value(last.getCreatedAt().toString()));
        verify(reactions).findSummariesByMessageIds(ids, viewer);
        verifyNoMoreInteractions(reactions);
    }

    @Test
    void shouldReturnAnonymousCountsOnTheLastPage() throws Exception {
        UUID debateId = givenDebate(DebateStatus.DONE);
        var cursor = new MessageCursor(Instant.parse("2026-01-01T12:00:00Z"), UUID.randomUUID());
        var message = new Message("Hello", UUID.randomUUID(), debateId, cursor.createdAt().minusSeconds(1));
        when(messages.findMessages(debateId, cursor, 31)).thenReturn(List.of(message));
        when(reactions.findSummariesByMessageIds(Set.of(message.getId()), null)).thenReturn(Map.of(
                message.getId(), new ReactionSummary(Map.of(ReactionType.AGREE, 3L), null)
        ));

        mockMvc.perform(get("/api/debates/{debateId}/messages", debateId)
                        .param("beforeCreatedAt", cursor.createdAt().toString())
                        .param("beforeId", cursor.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.messages[0].reactions.counts.AGREE").value(3))
                .andExpect(jsonPath("$.messages[0].reactions.myReaction").value(nullValue()))
                .andExpect(jsonPath("$.nextCursor").value(nullValue()));
        verifyNoInteractions(getUserUseCase);
    }

    @Test
    void shouldSkipReactionLookupForEmptyHistory() throws Exception {
        UUID debateId = givenDebate(DebateStatus.WAITING_FOR_READY);
        mockMvc.perform(get("/api/debates/{debateId}/messages", debateId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.messages").isEmpty())
                .andExpect(jsonPath("$.nextCursor").value(nullValue()));
        verifyNoInteractions(reactions);
    }

    @Test
    void shouldNotLoadMessagesOrReactionsForCanceledDebate() throws Exception {
        UUID debateId = givenDebate(DebateStatus.CANCELED);
        mockMvc.perform(get("/api/debates/{debateId}/messages", debateId))
                .andExpect(status().isNotFound());
        verifyNoInteractions(messages, reactions);
    }

    private UUID givenDebate(DebateStatus status) {
        UUID id = UUID.randomUUID();
        var debate = mock(Debate.class);
        when(debate.getStatus()).thenReturn(status);
        when(debates.findById(id)).thenReturn(Optional.of(debate));
        return id;
    }

    @Test
    void shouldSendTrimmedMessageAsCurrentUser() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        String content = "a".repeat(500);
        mockMvc.perform(post("/api/debates/{debateId}/messages", debateId)
                        .with(jwt().jwt(token -> token.subject("kinde-user-id")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content":"  %s  ", "userId":"%s"}
                                """.formatted(content, UUID.randomUUID())))
                .andExpect(status().isNoContent());
        verify(sendMessageUseCase).execute(content, userId, debateId);
    }

    @Test
    void shouldRejectAnonymousMessage() throws Exception {
        mockMvc.perform(post("/api/debates/{debateId}/messages", UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"Bonjour\"}"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(sendMessageUseCase);
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"content\":null}", "{\"content\":\"\"}", "{\"content\":\"   \"}"})
    void shouldRejectMissingOrBlankMessage(String body) throws Exception {
        givenCurrentUser();
        mockMvc.perform(post("/api/debates/{debateId}/messages", UUID.randomUUID())
                        .with(jwt().jwt(token -> token.subject("kinde-user-id")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(sendMessageUseCase);
    }

    @Test
    void shouldRejectOversizedMessage() throws Exception {
        givenCurrentUser();
        mockMvc.perform(post("/api/debates/{debateId}/messages", UUID.randomUUID())
                        .with(jwt().jwt(token -> token.subject("kinde-user-id")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"%s\"}".formatted("a".repeat(501))))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(sendMessageUseCase);
    }

    @Test
    void shouldRejectMessageOutsideParticipantsTurn() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        doThrow(new NotParticipantTurnException("Rejected"))
                .when(sendMessageUseCase).execute("Bonjour", userId, debateId);
        mockMvc.perform(post("/api/debates/{debateId}/messages", debateId)
                        .with(jwt().jwt(token -> token.subject("kinde-user-id")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"Bonjour\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_PARTICIPANT_TURN"));
    }

    private UUID givenCurrentUser() {
        UUID userId = UUID.randomUUID();
        when(getUserUseCase.execute("kinde-user-id"))
                .thenReturn(Optional.of(new UserView(userId, "alice", "kinde-user-id")));
        return userId;
    }
}
