package com.peithyra.api.debate.adapters;

import com.peithyra.api.debate.internal.adapters.web.DebateController;
import com.peithyra.api.debate.internal.application.dto.*;
import com.peithyra.api.debate.internal.application.exception.DebateAlreadyOngoingException;
import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotJoinableException;
import com.peithyra.api.debate.internal.application.port.in.JoinDebateUseCase;
import com.peithyra.api.debate.internal.application.port.in.LeaveDebateUseCase;
import com.peithyra.api.debate.internal.application.port.in.CreateDebateUseCase;
import com.peithyra.api.debate.internal.application.port.in.EndTurnUseCase;
import com.peithyra.api.debate.internal.application.port.in.ListDebatesUseCase;
import com.peithyra.api.config.internal.security.SecurityConfig;
import com.peithyra.api.debate.internal.application.port.in.ReadDebateUseCase;
import com.peithyra.api.debate.internal.domain.DebateFormat;
import com.peithyra.api.debate.internal.domain.DebateSide;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import com.peithyra.api.debate.internal.application.port.in.SetParticipantReadyUseCase;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotWaitingForReadyException;
import com.peithyra.api.debate.internal.domain.exceptions.ParticipantNotFoundException;
import com.peithyra.api.identity.GetUserUseCase;
import com.peithyra.api.identity.UserView;
import org.junit.jupiter.api.Test;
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
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;

@WebMvcTest(controllers = DebateController.class)
@Import(SecurityConfig.class)
@ActiveProfiles("test")
public class DebateControllerTest {

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @MockitoBean
    private GetUserUseCase getUserUseCase;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CreateDebateUseCase createDebateUseCase;

    @MockitoBean
    private ListDebatesUseCase listDebatesUseCase;

    @MockitoBean
    private ReadDebateUseCase readDebateUseCase;

    @MockitoBean
    private JoinDebateUseCase joinDebateUseCase;

    @MockitoBean
    private LeaveDebateUseCase leaveDebateUseCase;

    @MockitoBean
    private SetParticipantReadyUseCase setParticipantReadyUseCase;

    @MockitoBean
    private EndTurnUseCase endTurnUseCase;

    @Test
    void endsOnlyTheRequestedInterventionAsCurrentUser() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        mockMvc.perform(post("/api/debates/{debateId}/end-turn", debateId)
                        .with(jwt().jwt(token -> token.subject("kinde-user-id")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"turnNumber":3,"interventionNumber":2}
                                """))
                .andExpect(status().isNoContent());
        verify(endTurnUseCase).execute(debateId, userId, 3, 2);
    }

    @Test
    void rejectsIncompleteTurnIdentity() throws Exception {
        givenCurrentUser();
        mockMvc.perform(post("/api/debates/{debateId}/end-turn", UUID.randomUUID())
                        .with(jwt().jwt(token -> token.subject("kinde-user-id")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"turnNumber\":1}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(endTurnUseCase);
    }

    @Test
    void shouldSetReadinessForAuthenticatedUser() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        mockMvc.perform(put("/api/debates/{debateId}/ready", debateId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ready\":true}")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isNoContent());
        verify(setParticipantReadyUseCase).execute(debateId, userId, true);
    }

    @Test
    void shouldRejectAnonymousReadinessUpdate() throws Exception {
        mockMvc.perform(put("/api/debates/{debateId}/ready", UUID.randomUUID()))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(setParticipantReadyUseCase);
    }

    // JoinDebateUseCase

    @Test
    void shouldJoinDebateAsAuthenticatedUserAndReturnNoContent() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();

        mockMvc.perform(post("/api/debates/{debateId}/join", debateId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"side\":\"AGAINST\"}")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        verify(joinDebateUseCase).execute(new JoinDebateCommand(debateId, userId, DebateSide.AGAINST));
    }

    @Test
    void shouldRejectJoinWithoutAuthentication() throws Exception {
        mockMvc.perform(post("/api/debates/{debateId}/join", UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"side\":\"AGAINST\"}"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(joinDebateUseCase);
    }

    @Test
    void shouldRejectJoinWithoutOnboardedProfile() throws Exception {
        when(getUserUseCase.execute("kinde-user-id")).thenReturn(Optional.empty());

        mockMvc.perform(post("/api/debates/{debateId}/join", UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"side\":\"AGAINST\"}")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ONBOARDING_REQUIRED"));

        verifyNoInteractions(joinDebateUseCase);
    }

    @Test
    void shouldRejectJoinWithInvalidDebateId() throws Exception {
        mockMvc.perform(post("/api/debates/not-a-uuid/join")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"side\":\"AGAINST\"}")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(joinDebateUseCase);
    }

    @Test
    void shouldReturnNotFoundWhenJoiningMissingDebate() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        doThrow(new DebateNotFoundException("Debate not found"))
                .when(joinDebateUseCase).execute(new JoinDebateCommand(debateId, userId, DebateSide.AGAINST));

        mockMvc.perform(post("/api/debates/{debateId}/join", debateId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"side\":\"AGAINST\"}")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("DEBATE_NOT_FOUND"));
    }

    @Test
    void shouldReturnConflictWhenJoiningWithActiveDebate() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        doThrow(new DebateAlreadyOngoingException("User already has a debate in progress"))
                .when(joinDebateUseCase).execute(new JoinDebateCommand(debateId, userId, DebateSide.AGAINST));

        mockMvc.perform(post("/api/debates/{debateId}/join", debateId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"side\":\"AGAINST\"}")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DEBATE_ALREADY_ONGOING"));
    }

    @Test
    void shouldReturnConflictWhenDebateIsNotJoinable() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        doThrow(new DebateNotJoinableException("Debate is not available for joining"))
                .when(joinDebateUseCase).execute(new JoinDebateCommand(debateId, userId, DebateSide.AGAINST));

        mockMvc.perform(post("/api/debates/{debateId}/join", debateId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"side\":\"AGAINST\"}")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DEBATE_NOT_JOINABLE"));
    }

    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(strings = {"{}", "{\"side\":null}", "{\"side\":\"UNKNOWN\"}"})
    void shouldRejectMissingOrInvalidJoinSide(String body) throws Exception {
        mockMvc.perform(post("/api/debates/{debateId}/join", UUID.randomUUID())
                        .with(jwt())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(joinDebateUseCase);
    }

    @Test
    void shouldReturnConflictWhenRequestedSideIsFull() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        doThrow(new com.peithyra.api.debate.internal.domain.exceptions.DebateSideFullException("Debate side is full."))
                .when(joinDebateUseCase).execute(new JoinDebateCommand(debateId, userId, DebateSide.FOR));

        mockMvc.perform(post("/api/debates/{debateId}/join", debateId)
                        .with(jwt().jwt(token -> token.subject("kinde-user-id")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"side\":\"FOR\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DEBATE_SIDE_FULL"));
    }

    // LeaveDebateUseCase

    @Test
    void shouldLeaveAsAuthenticatedUserAndReturnNoContent() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();

        mockMvc.perform(post("/api/debates/{debateId}/leave", debateId)
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        verify(leaveDebateUseCase).execute(debateId, userId);
    }

    @Test
    void shouldRejectLeaveWithoutAuthentication() throws Exception {
        mockMvc.perform(post("/api/debates/{debateId}/leave", UUID.randomUUID()))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(leaveDebateUseCase);
    }

    @Test
    void shouldRejectLeaveWithoutOnboardedProfile() throws Exception {
        when(getUserUseCase.execute("kinde-user-id")).thenReturn(Optional.empty());
        mockMvc.perform(post("/api/debates/{debateId}/leave", UUID.randomUUID())
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ONBOARDING_REQUIRED"));
        verifyNoInteractions(leaveDebateUseCase);
    }

    @Test
    void shouldRejectLeaveWithInvalidDebateId() throws Exception {
        mockMvc.perform(post("/api/debates/not-a-uuid/leave")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(leaveDebateUseCase);
    }

    @Test
    void shouldReturnNotFoundWhenLeavingMissingDebate() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        doThrow(new DebateNotFoundException("Debate not found"))
                .when(leaveDebateUseCase).execute(debateId, userId);

        mockMvc.perform(post("/api/debates/{debateId}/leave", debateId)
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("DEBATE_NOT_FOUND"));
    }

    // CreateDebateUseCase

    @Test
    void shouldReturnCreatedWhenDebateIsCreated() throws Exception {
        UUID creatorId = UUID.randomUUID();
        UUID debateId = UUID.randomUUID();
        Instant createdAt = Instant.now();

        when(getUserUseCase.execute("kinde-user-id"))
                .thenReturn(Optional.of(new UserView(creatorId, "kinde-user-id", "John Doe")));

        DebateFormat debateFormat = new DebateFormat(3, 60);

        CreateDebateCommand expectedCommand = new CreateDebateCommand(
                "Moral and law are two separate matters",
                "This is about the relationship between moral and legal principles.",
                creatorId,
                DebateSide.FOR,
                debateFormat
        );

        when(createDebateUseCase.execute(expectedCommand))
                .thenReturn(new CreateDebateResponse(
                        debateId,
                        expectedCommand.proposition(),
                        expectedCommand.description(),
                        DebateStatus.WAITING_FOR_OPPONENT,
                        createdAt,
                        debateFormat
                ));

        String requestBody = String.format("""
                {
                    "proposition": "%s",
                    "description": "%s",
                    "side": "FOR",
                    "numberOfTurns": 3,
                    "turnTimeLimitSeconds": 60
                }
                """, expectedCommand.proposition(), expectedCommand.description());

        mockMvc.perform(post("/api/debates")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody)
                ).andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(debateId.toString()))
                .andExpect(jsonPath("$.proposition")
                        .value(expectedCommand.proposition()))
                .andExpect(jsonPath("$.status")
                        .value("WAITING_FOR_OPPONENT"));

        verify(createDebateUseCase).execute(expectedCommand);
    }

    @Test
    void shouldReturnBadRequestWhenPropositionIsBlank() throws Exception {
        String requestBody = """
                {
                    "proposition": "",
                    "description": "This description is sufficiently long.",
                    "side": "FOR",
                    "numberOfTurns": 3,
                    "turnTimeLimitSeconds": 60
                }
                """;

        mockMvc.perform(post("/api/debates")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(createDebateUseCase);
    }

    @Test
    void shouldReturnBadRequestWhenTimeLimitIsLowerThanMinimum() throws Exception {
        String requestBody = """
                {
                    "proposition": "This is a valid proposition.",
                    "description": "This description is sufficiently long.",
                    "side": "FOR",
                    "numberOfTurns": 3,
                    "turnTimeLimitSeconds": 10
                }
                """;

        mockMvc.perform(post("/api/debates")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(createDebateUseCase);
    }

    @Test
    void shouldHandleDebateAlreadyOngoingException() throws Exception {
        UUID creatorId = UUID.randomUUID();
        DebateFormat debateFormat = new DebateFormat(3, 60);

        CreateDebateCommand expectedCommand = new CreateDebateCommand(
                "Moral and law are two separate matters",
                "This is about the relationship between moral and legal principles.",
                creatorId,
                DebateSide.FOR,
                debateFormat
        );

        when(getUserUseCase.execute("kinde-user-id"))
                .thenReturn(Optional.of(new UserView(creatorId, "kinde-user-id", "John Doe")));

        when(createDebateUseCase.execute(expectedCommand))
                .thenThrow(new DebateAlreadyOngoingException("User already has an ongoing debate."));

        String requestBody = String.format("""
                {
                    "proposition": "%s",
                    "description": "%s",
                    "side": "FOR",
                    "numberOfTurns": 3,
                    "turnTimeLimitSeconds": 60
                }
                """, expectedCommand.proposition(), expectedCommand.description());

        mockMvc.perform(post("/api/debates")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isConflict());

        verify(createDebateUseCase).execute(expectedCommand);
    }

    // ListDebatesUseCase

    @Test
    void shouldListDebatesUsingRequestedPagination() throws Exception {
        ListDebateCommand expectedCommand = new ListDebateCommand(2, 5);

        when(listDebatesUseCase.execute(expectedCommand))
                .thenReturn(new PagedResult<>(
                        List.of(),
                        2,
                        5,
                        0,
                        0
                ));

        mockMvc.perform(get("/api/debates")
                        .param("page", "2")
                        .param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.size").value(5))
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.content").isArray());

        verify(listDebatesUseCase).execute(expectedCommand);
    }

    // ReadDebateUseCase

    @Test
    void shouldReturnDebateDetailsWhenGetDebateById() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID creatorId = UUID.randomUUID();
        DebateFormat debateFormat = new DebateFormat(3, 60);

        when(readDebateUseCase.execute(debateId))
                .thenReturn(new DebateDetails(
                        debateId,
                        "Moral and law are two separate matters",
                        "This is about the relationship between moral and legal principles.",
                        DebateStatus.WAITING_FOR_OPPONENT,
                        debateFormat,
                        creatorId,
                        Instant.now(),
                        null,
                        List.of(new ParticipantDetails(
                                creatorId,
                                "John Doe",
                                DebateSide.FOR,
                                false
                        ))
                ));

        long before = System.currentTimeMillis();
        var result = mockMvc.perform(get("/api/debates/{debateId}", debateId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(debateId.toString()))
                .andExpect(jsonPath("$.proposition").value("Moral and law are two separate matters"))
                .andExpect(jsonPath("$.status").value("WAITING_FOR_OPPONENT"))
                .andExpect(jsonPath("$.format.numberOfTurns").value(3))
                .andExpect(jsonPath("$.format.turnTimeLimitSeconds").value(60))
                .andExpect(jsonPath("$.description").value("This is about the relationship between moral and legal principles."))
                .andReturn();
        long after = System.currentTimeMillis();
        var response = result.getResponse();
        long receivedAt = Long.parseLong(response.getHeader("X-Server-Received-At"));
        long repliedAt = Long.parseLong(response.getHeader("X-Server-Time"));
        assertThat(receivedAt).isBetween(before, after);
        assertThat(repliedAt).isBetween(receivedAt, after);
    }
    // Test helpers

    private UUID givenCurrentUser() {
        UUID userId = UUID.randomUUID();
        when(getUserUseCase.execute("kinde-user-id"))
                .thenReturn(Optional.of(new UserView(userId, "alice", "kinde-user-id")));
        return userId;
    }

    @Test
    void shouldRejectReadinessUpdateForMissingDebate() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        doThrow(new DebateNotFoundException("Rejected"))
                .when(setParticipantReadyUseCase).execute(debateId, userId, true);
        mockMvc.perform(put("/api/debates/{debateId}/ready", debateId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ready\":true}")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("DEBATE_NOT_FOUND"));
    }

    @Test
    void shouldRejectReadinessUpdateForNonParticipant() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        doThrow(new ParticipantNotFoundException("Rejected"))
                .when(setParticipantReadyUseCase).execute(debateId, userId, true);
        mockMvc.perform(put("/api/debates/{debateId}/ready", debateId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ready\":true}")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PARTICIPANT_NOT_FOUND"));
    }

    @Test
    void shouldRejectReadinessUpdateForInvalidPhase() throws Exception {
        UUID debateId = UUID.randomUUID();
        UUID userId = givenCurrentUser();
        doThrow(new DebateNotWaitingForReadyException("Rejected"))
                .when(setParticipantReadyUseCase).execute(debateId, userId, true);
        mockMvc.perform(put("/api/debates/{debateId}/ready", debateId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ready\":true}")
                        .with(jwt().jwt(token -> token.subject("kinde-user-id"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DEBATE_NOT_WAITING_FOR_READY"));
    }

}
