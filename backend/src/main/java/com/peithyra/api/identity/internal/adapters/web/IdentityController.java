package com.peithyra.api.identity.internal.adapters.web;

import com.peithyra.api.identity.UserView;
import com.peithyra.api.identity.internal.application.port.in.CreateUserUseCase;
import com.peithyra.api.identity.internal.adapters.web.dto.ApiErrorResponse;
import com.peithyra.api.identity.web.CurrentUser;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/identity")
public class IdentityController {

    private final CreateUserUseCase createUserUseCase;

    public IdentityController(CreateUserUseCase createUserUseCase) {
        this.createUserUseCase = createUserUseCase;
    }

    @GetMapping("/me")
    public UserView getCurrentUser(@CurrentUser UserView user) {
        return user;
    }

    @PostMapping("/register")
    @ApiResponse(responseCode = "200", description = "Registered profile", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "409", description = "Profile conflict",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public UserView createCurrentUser(String username, @AuthenticationPrincipal Jwt jwt) {
        return createUserUseCase.execute(username, jwt.getSubject());
    }
}
