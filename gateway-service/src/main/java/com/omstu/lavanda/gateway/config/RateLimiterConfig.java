package com.omstu.lavanda.gateway.config;

import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import reactor.core.publisher.Mono;

/**
 * Конфигурация Rate Limiter на основе Redis.
 * Использует IP-адрес клиента как ключ ограничения.
 */
@Configuration
public class RateLimiterConfig {

    /**
     * KeyResolver по IP-адресу клиента.
     * Для каждого уникального IP — свой лимит запросов.
     */
    @Bean
    public KeyResolver ipKeyResolver() {
        return exchange -> {
            String ip = exchange.getRequest().getRemoteAddress() != null
                    ? exchange.getRequest().getRemoteAddress().getAddress().getHostAddress()
                    : "unknown";
            return Mono.just(ip);
        };
    }
}
