package com.peithyra.api.config.internal;

import com.peithyra.api.identity.GetUserUseCase;
import com.peithyra.api.identity.UserView;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import com.peithyra.api.debate.api.DebateAccess;


import java.util.UUID;

@Component
public class StompAuthenticationInterceptor implements ChannelInterceptor {

    private final JwtDecoder jwtDecoder;
    private final JwtAuthenticationConverter authenticationConverter = new JwtAuthenticationConverter();
    private final GetUserUseCase getUserUseCase;
    private final DebateAccess debateAccess;

    public StompAuthenticationInterceptor(JwtDecoder jwtDecoder, GetUserUseCase getUserUseCase, DebateAccess debateAccess) {
        this.jwtDecoder = jwtDecoder;
        this.getUserUseCase = getUserUseCase;
        this.debateAccess = debateAccess;
    }

    @Override
    public @Nullable Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor == null) {
            throw new IllegalStateException("Missing STOMP accessor");
        }

        switch (accessor.getCommand()) {
            case CONNECT -> handleConnect(accessor);
            case SUBSCRIBE -> handleSubscribe(accessor);
            case SEND -> throw new AccessDeniedException("Client messages are not allowed");
            case null -> {}
            default -> {
                // No action needed for other commands
            }
        }

        return message;
    }

    private void handleSubscribe(StompHeaderAccessor accessor) {
        String debateIdStr = getDebateIdStr(accessor);
        try {
            UUID debateId = UUID.fromString(debateIdStr);
            UUID userId = UUID.fromString(((JwtAuthenticationToken) accessor.getUser()).getName());
            if (!debateAccess.canAccessDebate(debateId, userId)) {
                throw new AccessDeniedException("User does not have access to the debate: " + debateId);
            }
        } catch (IllegalArgumentException e) {
            throw new BadCredentialsException("Invalid debate ID format: " + debateIdStr, e);
        }
    }

    private void handleConnect(StompHeaderAccessor accessor) {
        String authToken = accessor.getFirstNativeHeader("Authorization");
        if (authToken == null || !authToken.startsWith("Bearer ")) {
            throw new BadCredentialsException("Missing Bearer token");
        }

        String token = authToken.substring(7);

        Jwt jwt;
        try {
            jwt = jwtDecoder.decode(token);
        } catch (JwtException exception) {
            throw new BadCredentialsException("Invalid Bearer token", exception);
        }

        UserView user = getUserUseCase.execute(jwt.getSubject()).orElseThrow(() -> new BadCredentialsException("User not found. Onboarding required."));
        var authentication = new JwtAuthenticationToken(jwt, authenticationConverter.convert(jwt).getAuthorities(), user.id().toString());

        accessor.setUser(authentication);
    }

    private static @NonNull String getDebateIdStr(StompHeaderAccessor accessor) {
        if (accessor.getUser() == null || !(accessor.getUser() instanceof JwtAuthenticationToken)) {
            throw new BadCredentialsException("Missing or invalid authentication for subscription");
        }

        String destination = accessor.getDestination();
        final String DEBATE_TOPIC_PREFIX = "/topic/debates/";
        if (destination == null || !destination.startsWith(DEBATE_TOPIC_PREFIX)) {
            throw new AccessDeniedException("Invalid subscription destination: " + destination);
        }

        String debateIdStr = destination.substring(DEBATE_TOPIC_PREFIX.length());
        return debateIdStr;
    }
}
