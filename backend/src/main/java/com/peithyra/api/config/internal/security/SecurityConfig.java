package com.peithyra.api.config.internal.security;


import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, Environment environment) {
        if (environment.matchesProfiles("dev")) {
            http.authorizeHttpRequests(auth -> auth.requestMatchers(HttpMethod.GET,
                    "/scalar", "/scalar/scalar.js", "/v3/api-docs", "/v3/api-docs.yaml").permitAll());
        }
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET,"/api/debates").permitAll()
                        .requestMatchers(HttpMethod.GET,"/api/debates/{id}").permitAll()
                        .requestMatchers(HttpMethod.GET,"/api/debates/{id}/messages").permitAll()
                        .requestMatchers("/actuator/health").permitAll()
                        .requestMatchers("/ws").permitAll()
                        .anyRequest().authenticated()
                )
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()));

        return http.build();
    }


}
