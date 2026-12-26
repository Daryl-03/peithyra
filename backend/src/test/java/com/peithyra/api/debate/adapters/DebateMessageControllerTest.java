package com.peithyra.api.debate.adapters;

import com.peithyra.api.debate.internal.adapters.web.DebateMessageController;
import com.peithyra.api.debate.internal.application.port.in.GetMessageHistoryUseCase;
import com.peithyra.api.debate.internal.application.port.in.SendMessageUseCase;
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

import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = DebateMessageController.class)
@Import(SecurityConfig.class)
@ActiveProfiles("test")
public class DebateMessageControllerTest {

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @MockitoBean
    private GetUserUseCase getUserUseCase;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private GetMessageHistoryUseCase getMessageHistoryUseCase;

    @MockitoBean
    private SendMessageUseCase sendMessageUseCase;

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
