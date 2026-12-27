package com.peithyra.api.identity.adapters;

import com.peithyra.api.identity.GetUserUseCase;
import com.peithyra.api.identity.UserView;
import com.peithyra.api.identity.web.CurrentUser;
import com.peithyra.api.identity.web.exceptions.OnboardingRequiredException;
import com.peithyra.api.identity.internal.adapters.web.config.CurrentUserArgumentResolver;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.core.MethodParameter;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.server.ResponseStatusException;
import java.security.Principal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CurrentUserArgumentResolverTest {
    private final GetUserUseCase getUser = mock(GetUserUseCase.class);
    private final CurrentUserArgumentResolver resolver = new CurrentUserArgumentResolver(getUser);
    private final NativeWebRequest request = mock(NativeWebRequest.class);
    void parameters(@CurrentUser UserView user, UserView plain, @CurrentUser String wrongType,
                    @CurrentUser(required = false) @Nullable UserView optionalUser) {
        // Intentionally empty: this method only provides parameter metadata for reflection-based resolver tests.
    }

    private MethodParameter parameter(int index) throws NoSuchMethodException {
        var method = getClass().getDeclaredMethod("parameters", UserView.class, UserView.class, String.class, UserView.class);
        return new MethodParameter(method, index);
    }

    @Test void supportsOnlyAnnotatedUserView() throws Exception {
        assertTrue(resolver.supportsParameter(parameter(0)));
        assertFalse(resolver.supportsParameter(parameter(1)));
        assertFalse(resolver.supportsParameter(parameter(2)));
        assertTrue(resolver.supportsParameter(parameter(3)));
    }

    @Test void rejectsMissingWrongAndUnauthenticatedPrincipalsByDefault() throws Exception {
        var required = parameter(0);
        var token = token();
        token.setAuthenticated(false);
        for (Principal principal : new Principal[]{null, () -> "other", token}) {
            when(request.getUserPrincipal()).thenReturn(principal);
            var error = assertThrows(ResponseStatusException.class,
                    () -> resolver.resolveArgument(required, null, request, null));
            assertEquals(401, error.getStatusCode().value());
        }
        verifyNoInteractions(getUser);
    }

    @Test void returnsNullWithoutLookingUpAProfileWhenAuthenticationIsOptional() throws Exception {
        var optional = parameter(3);
        assertNull(resolver.resolveArgument(optional, null, request, null));
        var unauthenticated = token();
        unauthenticated.setAuthenticated(false);
        when(request.getUserPrincipal()).thenReturn(unauthenticated);
        assertNull(resolver.resolveArgument(optional, null, request, null));
        verifyNoInteractions(getUser);
    }

    @ParameterizedTest
    @ValueSource(ints = {0, 3})
    void resolvesBySubject(int index) throws Exception {
        var user = new UserView(UUID.randomUUID(), "Alice", "kinde-1");
        when(request.getUserPrincipal()).thenReturn(token());
        when(getUser.execute("kinde-1")).thenReturn(Optional.of(user));
        assertSame(user, resolver.resolveArgument(parameter(index), null, request, null));
    }

    @ParameterizedTest
    @ValueSource(ints = {0, 3})
    void requiresOnboardingWhenMissing(int index) throws Exception {
        var currentUser = parameter(index);
        when(request.getUserPrincipal()).thenReturn(token());
        when(getUser.execute("kinde-1")).thenReturn(Optional.empty());
        assertThrows(OnboardingRequiredException.class, () -> resolver.resolveArgument(currentUser, null, request, null));
    }
    private JwtAuthenticationToken token() {
        return new JwtAuthenticationToken(Jwt.withTokenValue("test").header("alg", "RS256")
                .subject("kinde-1").build(), List.of());
    }
}
