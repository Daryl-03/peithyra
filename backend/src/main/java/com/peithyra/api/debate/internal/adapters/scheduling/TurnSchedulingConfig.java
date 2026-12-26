package com.peithyra.api.debate.internal.adapters.scheduling;

import org.springframework.boot.task.SimpleAsyncTaskSchedulerBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.concurrent.SimpleAsyncTaskScheduler;

@Configuration(proxyBeanMethods = false)
class TurnSchedulingConfig {
    @Bean
    SimpleAsyncTaskScheduler turnTaskScheduler(SimpleAsyncTaskSchedulerBuilder builder) {
        return builder.threadNamePrefix("turn-expiration-").build();
    }
}
