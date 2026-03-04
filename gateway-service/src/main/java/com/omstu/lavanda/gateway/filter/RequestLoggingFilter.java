package com.omstu.lavanda.gateway.filter;

import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.UUID;

/**
 * Глобальный фильтр логирования всех входящих запросов через API Gateway.
 * <p>
 * Логирует: метод, URI, IP клиента, User-Agent, время обработки,
 * HTTP-статус ответа и Correlation ID для трассировки.
 */
@Slf4j
@Component
public class RequestLoggingFilter implements GlobalFilter, Ordered {

    private static final String REQUEST_TIME_ATTR = "requestStartTime";
    private static final String CORRELATION_ID_HEADER = "X-Correlation-Id";

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();

        // Генерируем Correlation ID для трассировки запроса
        String correlationId = UUID.randomUUID().toString().substring(0, 8);
        long startTime = Instant.now().toEpochMilli();

        String method = request.getMethod() != null ? request.getMethod().name() : "UNKNOWN";
        String uri = request.getURI().getPath();
        String queryString = request.getURI().getQuery();
        String clientIp = request.getRemoteAddress() != null
                ? request.getRemoteAddress().getAddress().getHostAddress()
                : "unknown";
        String userAgent = request.getHeaders().getFirst("User-Agent");
        String userId = request.getHeaders().getFirst("X-User-Id");

        log.info("[{}] ──▶ {} {} {} | IP: {} | User: {} | UA: {}",
                correlationId, method, uri,
                queryString != null ? "?" + queryString : "",
                clientIp,
                userId != null ? userId : "anonymous",
                userAgent != null ? userAgent.substring(0, Math.min(userAgent.length(), 50)) : "N/A"
        );

        // Добавляем Correlation ID в заголовки запроса и ответа
        ServerHttpRequest modifiedRequest = request.mutate()
                .header(CORRELATION_ID_HEADER, correlationId)
                .build();

        return chain.filter(exchange.mutate().request(modifiedRequest).build())
                .then(Mono.fromRunnable(() -> {
                    ServerHttpResponse response = exchange.getResponse();
                    long duration = Instant.now().toEpochMilli() - startTime;

                    // Добавляем Correlation ID в заголовок ответа
                    response.getHeaders().add(CORRELATION_ID_HEADER, correlationId);

                    int statusCode = response.getStatusCode() != null
                            ? response.getStatusCode().value()
                            : 0;

                    if (statusCode >= 400) {
                        log.warn("[{}] ◀── {} {} | Status: {} | Duration: {}ms",
                                correlationId, method, uri, statusCode, duration);
                    } else {
                        log.info("[{}] ◀── {} {} | Status: {} | Duration: {}ms",
                                correlationId, method, uri, statusCode, duration);
                    }
                }));
    }

    @Override
    public int getOrder() {
        // Выполняется после JwtAuthenticationFilter (order=-1)
        return 1;
    }
}
