package com.peithyra.api.config.internal;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class LogEnrichFilterTest {
    private final LogEnrichFilter filter = new LogEnrichFilter();
    private final Logger logger = (Logger) LoggerFactory.getLogger(LogEnrichFilter.class);
    private final ListAppender<ILoggingEvent> appender = new ListAppender<>() {
        @Override
        protected void append(ILoggingEvent event) {
            event.prepareForDeferredProcessing();
            super.append(event);
        }
    };
    private Map<String, String> previousMdc;
    private Level previousLevel;

    @BeforeEach
    void captureLogs() {
        previousMdc = MDC.getCopyOfContextMap();
        MDC.clear();
        previousLevel = logger.getLevel();
        logger.setLevel(Level.INFO);
        appender.start();
        logger.addAppender(appender);
    }

    @AfterEach
    void restoreLoggingContext() {
        logger.detachAppender(appender);
        appender.stop();
        logger.setLevel(previousLevel);
        MDC.clear();
        if (previousMdc != null) {
            MDC.setContextMap(previousMdc);
        }
    }

    @Test
    void exposesSameRequestIdInMdcResponseAndLog() throws Exception {
        var response = new MockHttpServletResponse();
        MDC.put("otherKey", "preserved");

        filter.doFilter(request(), response, (req, res) -> {
            var requestId = MDC.get("requestId");
            assertNotNull(requestId);
            assertDoesNotThrow(() -> UUID.fromString(requestId));
            assertEquals(requestId, response.getHeader("X-Request-ID"));
            assertEquals("preserved", MDC.get("otherKey"));
        });

        assertNull(MDC.get("requestId"));
        assertEquals("preserved", MDC.get("otherKey"));
        assertEquals(response.getHeader("X-Request-ID"),
                onlyLog().getMDCPropertyMap().get("requestId"));
    }

    @ParameterizedTest
    @ValueSource(ints = {200, 400, 499, 500, 503})
    void logsResponseStatusAtExpectedLevel(int status) throws Exception {
        var response = new MockHttpServletResponse();

        filter.doFilter(request(), response, (req, res) -> response.setStatus(status));

        var event = onlyLog();
        assertEquals(status >= 500 ? Level.ERROR : Level.INFO, event.getLevel());
        assertTrue(event.getFormattedMessage().matches(
                "HTTP POST /debates status=" + status + " durationMs=\\d+"));
        assertNull(MDC.get("requestId"));
    }

    @Test
    void propagatesServletExceptionAndCleansMdc() {
        assertFailureIsPropagatedAndLogged(new ServletException("chain failed"));
    }

    @Test
    void propagatesIOExceptionAndCleansMdc() {
        assertFailureIsPropagatedAndLogged(new IOException("chain failed"));
    }

    @Test
    void propagatesRuntimeExceptionAndCleansMdc() {
        assertFailureIsPropagatedAndLogged(new IllegalStateException("chain failed"));
    }

    @Test
    void generatesDifferentIdsForSuccessiveRequests() throws Exception {
        var firstResponse = new MockHttpServletResponse();
        var secondResponse = new MockHttpServletResponse();

        filter.doFilter(request(), firstResponse, (req, res) -> {});
        assertNull(MDC.get("requestId"));
        filter.doFilter(request(), secondResponse, (req, res) -> {});

        assertNotNull(firstResponse.getHeader("X-Request-ID"));
        assertNotNull(secondResponse.getHeader("X-Request-ID"));
        assertNotEquals(firstResponse.getHeader("X-Request-ID"),
                secondResponse.getHeader("X-Request-ID"));
        assertNull(MDC.get("requestId"));
    }

    private void assertFailureIsPropagatedAndLogged(Exception failure) {
        var response = new MockHttpServletResponse();
        MDC.put("otherKey", "preserved");
        FilterChain chain = (req, res) -> {
            assertEquals(response.getHeader("X-Request-ID"), MDC.get("requestId"));
            switch (failure) {
                case ServletException exception -> throw exception;
                case IOException exception -> throw exception;
                case RuntimeException exception -> throw exception;
                default -> throw new AssertionError("Unsupported test exception", failure);
            }
        };

        var thrown = assertThrows(failure.getClass(),
                () -> filter.doFilter(request(), response, chain));

        assertSame(failure, thrown);
        assertNull(MDC.get("requestId"));
        assertEquals("preserved", MDC.get("otherKey"));
        var event = onlyLog();
        assertEquals(Level.ERROR, event.getLevel());
        assertTrue(event.getFormattedMessage().matches(
                "HTTP POST /debates outcome=exception durationMs=\\d+"));
        assertEquals(response.getHeader("X-Request-ID"),
                event.getMDCPropertyMap().get("requestId"));
    }

    private MockHttpServletRequest request() {
        return new MockHttpServletRequest("POST", "/debates");
    }

    private ILoggingEvent onlyLog() {
        assertEquals(1, appender.list.size());
        return appender.list.getFirst();
    }
}
