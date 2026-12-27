package com.peithyra.api.debate.adapters;

import com.peithyra.api.config.internal.security.SecurityConfig;
import com.peithyra.api.debate.internal.adapters.web.DebateReactionController;
import com.peithyra.api.debate.internal.application.ReactionAccess;
import com.peithyra.api.debate.internal.application.port.in.DeleteReactionUseCase;
import com.peithyra.api.debate.internal.application.port.in.SetReactionUseCase;
import com.peithyra.api.debate.internal.application.port.out.DebateEventPublisher;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.application.port.out.MessageRepository;
import com.peithyra.api.debate.internal.application.port.out.ReactionRepository;
import com.peithyra.api.debate.internal.domain.*;
import com.peithyra.api.debate.internal.domain.events.ReactionChanged;
import com.peithyra.api.identity.GetUserUseCase;
import com.peithyra.api.identity.UserView;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(DebateReactionController.class)
@Import({SecurityConfig.class, ReactionAccess.class, SetReactionUseCase.class, DeleteReactionUseCase.class})
@ActiveProfiles("test")
class DebateReactionControllerTest {
    private static final String PATH = "/api/debates/{debateId}/messages/{messageId}/reaction";
    private final UUID debateId = UUID.randomUUID();
    private final UUID messageId = UUID.randomUUID();
    private final UUID userId = UUID.randomUUID();

    @Autowired private MockMvc mvc;
    @MockitoBean private JwtDecoder decoder;
    @MockitoBean private GetUserUseCase users;
    @MockitoBean private DebateRepository debates;
    @MockitoBean private MessageRepository messages;
    @MockitoBean private ReactionRepository reactions;
    @MockitoBean private DebateEventPublisher events;

    @Test
    void putUsesCurrentProfileAndPublishesOnlyOnce() throws Exception {
        givenDebate(DebateStatus.ONGOING);
        when(messages.existsByIdAndDebateId(messageId, debateId)).thenReturn(true);
        var reaction = new Reaction(messageId, userId, ReactionType.LOVE);
        var change = new ReactionChange(ReactionType.AGREE, ReactionType.LOVE);
        when(reactions.save(reaction)).thenReturn(Optional.of(change)).thenReturn(Optional.empty());

        mvc.perform(authenticated("PUT")).andExpect(status().isNoContent());
        verify(events).publish(new ReactionChanged(debateId, messageId, change));
        mvc.perform(authenticated("PUT")).andExpect(status().isNoContent());
        verify(reactions, times(2)).save(reaction);
        verifyNoMoreInteractions(events);
    }

    @Test
    void deleteAfterDebateCompletionRemovesOnlyOwnReactionAndPublishesOnlyOnce() throws Exception {
        givenDebate(DebateStatus.DONE);
        when(messages.existsByIdAndDebateId(messageId, debateId)).thenReturn(true);
        var change = new ReactionChange(ReactionType.LOVE, null);
        when(reactions.delete(messageId, userId)).thenReturn(Optional.of(change)).thenReturn(Optional.empty());

        mvc.perform(authenticated("DELETE")).andExpect(status().isNoContent());
        verify(events).publish(new ReactionChanged(debateId, messageId, change));
        mvc.perform(authenticated("DELETE")).andExpect(status().isNoContent());
        verify(reactions, times(2)).delete(messageId, userId);
        verifyNoMoreInteractions(events);
    }

    @ParameterizedTest
    @ValueSource(strings = {"PUT", "DELETE"})
    void rejectsAnonymousRequests(String method) throws Exception {
        mvc.perform(command(method)).andExpect(status().isUnauthorized());
        verifyNoInteractions(users, debates, messages, reactions, events);
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"type\":null}", "{\"type\":\"UNKNOWN\"}", "{\"type\":0}", "{\"type\":\"0\"}"})
    void rejectsInvalidReactionType(String body) throws Exception {
        mvc.perform(authenticated("PUT").content(body)).andExpect(status().isBadRequest());
        verifyNoInteractions(debates, messages, reactions, events);
    }

    @ParameterizedTest
    @ValueSource(strings = {"PUT", "DELETE"})
    void hidesCanceledDebates(String method) throws Exception {
        givenDebate(DebateStatus.CANCELED);
        mvc.perform(authenticated(method)).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("DEBATE_NOT_FOUND"));
        verifyNoInteractions(messages, reactions, events);
    }

    @ParameterizedTest
    @ValueSource(strings = {"PUT", "DELETE"})
    void rejectsMessagesOutsideTheDebate(String method) throws Exception {
        givenDebate(DebateStatus.ONGOING);
        when(messages.existsByIdAndDebateId(messageId, debateId)).thenReturn(false);
        mvc.perform(authenticated(method)).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("MESSAGE_NOT_FOUND"));
        verify(messages).existsByIdAndDebateId(messageId, debateId);
        verifyNoInteractions(reactions, events);
    }

    private MockHttpServletRequestBuilder command(String method) {
        var request = request(HttpMethod.valueOf(method), PATH, debateId, messageId);
        if ("PUT".equals(method)) {
            request.contentType(MediaType.APPLICATION_JSON).content("{\"type\":\"LOVE\"}");
        }
        return request;
    }

    private MockHttpServletRequestBuilder authenticated(String method) {
        when(users.execute("subject")).thenReturn(Optional.of(new UserView(userId, "alice", "subject")));
        return command(method).with(jwt().jwt(token -> token.subject("subject")));
    }

    private void givenDebate(DebateStatus status) {
        var debate = mock(Debate.class);
        when(debate.getStatus()).thenReturn(status);
        when(debates.findById(debateId)).thenReturn(Optional.of(debate));
    }
}
