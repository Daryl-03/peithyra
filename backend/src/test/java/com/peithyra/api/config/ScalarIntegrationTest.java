package com.peithyra.api.config;

import com.peithyra.api.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@ActiveProfiles({"test", "dev"})
class ScalarIntegrationTest {
    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper mapper;

    @Test
    void servesScalarWithItsLocalBundleAndBothOpenApiFormats() throws Exception {
        mvc.perform(get("/scalar"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("/scalar/scalar.js")))
                .andExpect(content().string(containsString("/v3/api-docs")));
        mvc.perform(get("/scalar/scalar.js")).andExpect(status().isOk());
        mvc.perform(get("/v3/api-docs.yaml")).andExpect(status().isOk())
                .andExpect(content().string(containsString("Peithyra API")));
        mvc.perform(get("/identity/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void documentsPublicOptionalAndAuthenticatedOperations() throws Exception {
        var body = mvc.perform(get("/v3/api-docs")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        var spec = mapper.readTree(body);
        var paths = spec.get("paths");
        var creation = paths.get("/api/debates").get("post").get("responses");
        assertTrue(creation.has("201"));
        assertFalse(creation.has("200"));
        assertTrue(creation.has("409"));
        assertEquals("#/components/schemas/ApiErrorResponse",
                creation.at("/409/content/application~1json/schema/$ref").asString());
        assertEquals("#/components/schemas/CreateDebateResponse",
                creation.at("/201/content/application~1json/schema/$ref").asString());
        assertTrue(paths.get("/identity/register").at("/post/responses/200").isObject());
        assertEquals("bearer", spec.at("/components/securitySchemes/bearerAuth/scheme").asString());
        assertFalse(paths.has("/actuator/health"));
        assertFalse(paths.get("/api/debates").get("get").has("security"));
        var messages = paths.get("/api/debates/{debateId}/messages");
        var history = messages.get("get");
        assertTrue(history.at("/security/0/bearerAuth").isArray());
        assertTrue(history.at("/security/1").isObject());
        assertTrue(history.at("/security/1").isEmpty());
        assertEquals(4, history.get("parameters").size());
        assertFalse(history.has("requestBody"));
        var send = messages.get("post");
        assertTrue(send.at("/security/0/bearerAuth").isArray());
        assertEquals(1, send.get("security").size());
        assertEquals(1, send.get("parameters").size());
        assertTrue(send.at("/responses/204").isObject());
        assertTrue(send.at("/responses/409").isObject());
        assertEquals("#/components/schemas/SendMessageRequest",
                send.at("/requestBody/content/application~1json/schema/$ref").asString());
        assertEquals(1, spec.at("/components/schemas/SendMessageRequest/properties/content/minLength").asInt());
        assertTrue(history.at("/responses/400").isObject());
        assertTrue(history.at("/responses/404").isObject());
        assertEquals("null", spec.at("/components/schemas/MessagePage/properties/nextCursor/anyOf/1/type").asString());
        assertEquals("null", spec.at("/components/schemas/DebateDetails/properties/activeTurn/anyOf/1/type").asString());
        assertEquals("null", spec.at("/components/schemas/ReactionSummary/properties/myReaction/anyOf/1/type").asString());
        assertTrue(paths.get("/identity/me").at("/get/security/0/bearerAuth").isArray());
        assertTrue(paths.get("/identity/register").at("/post/security/0/bearerAuth").isArray());
        assertFalse(spec.at("/components/schemas").has("Jwt"));
    }
}
