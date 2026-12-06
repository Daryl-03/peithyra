package com.peithyra.api.config.internal;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

@Component
public class LogEnrichFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(LogEnrichFilter.class);

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) throws ServletException, IOException {
        var requestId = UUID.randomUUID().toString();
        MDC.put("requestId", requestId);
        long startedAt = System.nanoTime();

        boolean failed = false;
        try {
            response.setHeader("X-Request-ID", requestId);
            filterChain.doFilter(request, response);

        } catch (Exception e) {
            failed = true;
            throw e;
        } finally {

            try {
                long durationInMs = (System.nanoTime() - startedAt) / 1_000_000;
                if(failed){
                    log.error("HTTP {} {} outcome=exception durationMs={}",
                            request.getMethod(),
                            request.getRequestURI(),
                            durationInMs);
                } else if( response.getStatus() >= 500){
                    log.error("HTTP {} {} status={} durationMs={}",
                            request.getMethod(),
                            request.getRequestURI(),
                            response.getStatus(),
                            durationInMs);
                }
                else {
                    log.info("HTTP {} {} status={} durationMs={}",
                            request.getMethod(),
                            request.getRequestURI(),
                            response.getStatus(),
                            durationInMs);
                }

            } finally {
                MDC.remove("requestId");

            }
        }
    }
}