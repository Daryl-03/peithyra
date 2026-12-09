package com.peithyra.api.config.internal;

import com.peithyra.api.identity.GetUserUseCase;
import com.peithyra.api.identity.UserView;
import org.jspecify.annotations.Nullable;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
public class StompAuthenticationInterceptor implements ChannelInterceptor {

    private final JwtDecoder jwtDecoder;
    private final JwtAuthenticationConverter authenticationConverter = new JwtAuthenticationConverter();
    private final GetUserUseCase getUserUseCase;

    public StompAuthenticationInterceptor(JwtDecoder jwtDecoder, GetUserUseCase getUserUseCase) {
        this.jwtDecoder = jwtDecoder;
        this.getUserUseCase = getUserUseCase;
    }

    @Override
    public @Nullable Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor == null) {
            throw new IllegalStateException("Missing STOMP accessor");
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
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

        return message;
    }
}
