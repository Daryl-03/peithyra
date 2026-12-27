package com.peithyra.api.config;

import com.peithyra.api.config.internal.StompAuthenticationInterceptor;
import com.peithyra.api.debate.internal.application.port.in.CheckDebateSubscriptionAccessUseCase;
import com.peithyra.api.debate.internal.application.port.out.DebateRepository;
import com.peithyra.api.debate.internal.domain.Debate;
import com.peithyra.api.debate.internal.domain.DebateStatus;
import com.peithyra.api.identity.GetUserUseCase;
import com.peithyra.api.identity.UserView;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class StompAuthenticationInterceptorTest {
    private final JwtDecoder decoder = mock(JwtDecoder.class);
    private final GetUserUseCase users = mock(GetUserUseCase.class);
    private final DebateRepository debates = mock(DebateRepository.class);
    private final CheckDebateSubscriptionAccessUseCase access = new CheckDebateSubscriptionAccessUseCase(debates);
    private final StompAuthenticationInterceptor interceptor = new StompAuthenticationInterceptor(decoder, users, access);
    private final MessageChannel channel = mock(MessageChannel.class);
    private final UUID id = UUID.randomUUID();

    private void send(StompHeaderAccessor headers) {
        headers.setLeaveMutable(true);
        var message = MessageBuilder.createMessage(new byte[0], headers.getMessageHeaders());
        assertSame(message, interceptor.preSend(message, channel));
    }

    private StompHeaderAccessor connect(String header) {
        var headers = StompHeaderAccessor.create(StompCommand.CONNECT);
        if (header != null) {
            headers.setNativeHeader("Authorization", header);
        }
        send(headers);
        return headers;
    }

    private void subscribe(String destination) {
        var headers = StompHeaderAccessor.create(StompCommand.SUBSCRIBE);
        headers.setDestination(destination);
        send(headers);
    }

    @Test
    void anonymousConnectDoesNotLookUpAProfile() {
        assertNull(connect(null).getUser());
        verifyNoInteractions(users, decoder);
    }

    @Test
    void mapsValidTokenToInternalProfileId() {
        var jwt = Jwt.withTokenValue("token").header("alg", "RS256").subject("alice").build();
        when(decoder.decode("token")).thenReturn(jwt);
        assertThrows(BadCredentialsException.class, () -> connect("Bearer token"));
        when(users.execute("alice")).thenReturn(Optional.of(new UserView(id, "Alice", "alice")));
        assertEquals(id.toString(), connect("Bearer token").getUser().getName());
    }

    @ParameterizedTest
    @ValueSource(strings = {"Basic abc", "Bearer ", "Bearer expired"})
    void rejectsMalformedOrInvalidTokens(String header) {
        when(decoder.decode("expired")).thenThrow(new JwtException("Expired"));
        assertThrows(BadCredentialsException.class, () -> connect(header));
        verifyNoInteractions(users);
    }

    @ParameterizedTest
    @EnumSource(DebateStatus.class)
    void restrictsSubscriptionsToWaitingAndLiveDebates(DebateStatus status) {
        var debate = mock(Debate.class);
        when(debate.getStatus()).thenReturn(status);
        when(debates.findById(id)).thenReturn(Optional.of(debate));
        String destination = "/topic/debates/" + id;
        if (status == DebateStatus.DONE || status == DebateStatus.CANCELED) {
            assertThrows(AccessDeniedException.class, () -> subscribe(destination));
        } else {
            subscribe(destination);
        }
    }

    @Test
    void rejectsUnknownDestinationsAndClientWrites() {
        assertFalse(access.canSubscribeToDebate(null));
        assertThrows(AccessDeniedException.class, () -> subscribe("/topic/debates/" + id));
        assertThrows(AccessDeniedException.class, () -> subscribe("/topic/debates/invalid"));
        assertThrows(AccessDeniedException.class, () -> subscribe("/topic/other"));
        var subscriptionWithoutDestination = StompHeaderAccessor.create(StompCommand.SUBSCRIBE);
        var clientWrite = StompHeaderAccessor.create(StompCommand.SEND);
        assertThrows(AccessDeniedException.class, () -> send(subscriptionWithoutDestination));
        assertThrows(AccessDeniedException.class, () -> send(clientWrite));
        send(StompHeaderAccessor.create(StompCommand.DISCONNECT));
        var messageWithoutStompHeaders = MessageBuilder.withPayload("x").build();
        assertThrows(IllegalStateException.class, () -> interceptor.preSend(messageWithoutStompHeaders, channel));
    }
}
