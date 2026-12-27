package com.peithyra.api.config.internal;

import com.peithyra.api.identity.web.CurrentUser;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.ComposedSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springdoc.core.customizers.OperationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.MethodParameter;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.Set;

@Configuration(proxyBeanMethods = false)
@Profile("dev")
class OpenApiConfig {
    private static final String BEARER = "bearerAuth";

    @Bean
    OpenAPI peithyraApi() {
        var jwt = new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT");
        return new OpenAPI()
                .info(new Info().title("Peithyra API").version("1")
                        .description("Use a Kinde access token for authenticated operations. Omit it for public reads."))
                .components(new Components().addSecuritySchemes(BEARER, jwt));
    }

    @Bean
    OperationCustomizer documentHttpResponses() {
        return (operation, handler) -> {
            for (var parameter : handler.getMethodParameters()) {
                documentRequestErrors(operation, parameter);
                documentAuthentication(operation, parameter);
            }
            return operation;
        };
    }

    private static void documentRequestErrors(Operation operation, MethodParameter parameter) {
        boolean pathVariable = parameter.hasParameterAnnotation(PathVariable.class);
        if (pathVariable || parameter.hasParameterAnnotation(RequestBody.class)
                || parameter.hasParameterAnnotation(RequestParam.class)) {
            operation.getResponses().putIfAbsent("400", new ApiResponse().description("Invalid request"));
        }
        if (pathVariable) {
            operation.getResponses().putIfAbsent("404", new ApiResponse().description("Resource not found"));
        }
    }

    private static void documentAuthentication(Operation operation, MethodParameter parameter) {
        var user = parameter.getParameterAnnotation(CurrentUser.class);
        if (user == null && !parameter.hasParameterAnnotation(AuthenticationPrincipal.class)) {
            return;
        }
        operation.addSecurityItem(new SecurityRequirement().addList(BEARER));
        boolean optional = user != null && !user.required();
        if (optional) {
            operation.addSecurityItem(new SecurityRequirement());
        }
        operation.getResponses().addApiResponse("401", new ApiResponse()
                .description(optional ? "Invalid access token" : "Missing or invalid access token"));
        if (user != null) {
            operation.getResponses().addApiResponse("403", new ApiResponse()
                    .description("A Peithyra profile or additional permissions are required"));
        }
    }

    @Bean
    OpenApiCustomizer nullableLiveFields() {
        // Springdoc misses JSpecify nullability on record components, including references and enums.
        return api -> {
            allowNull(api, "DebateDetails", "activeTurn");
            allowNull(api, "MessagePage", "nextCursor");
            allowNull(api, "ReactionSummary", "myReaction");
        };
    }

    private static void allowNull(OpenAPI api, String model, String property) {
        Schema<?> schema = api.getComponents().getSchemas().get(model);
        if (schema != null && schema.getProperties() != null) {
            schema.getProperties().computeIfPresent(property, (key, value) ->
                    new ComposedSchema().addAnyOfItem(value).addAnyOfItem(new Schema<>().types(Set.of("null"))));
        }
    }
}
