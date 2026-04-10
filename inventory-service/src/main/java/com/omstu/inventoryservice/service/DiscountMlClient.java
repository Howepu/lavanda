package com.omstu.inventoryservice.service;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.omstu.inventoryservice.dto.DiscountPredictionRequest;
import com.omstu.inventoryservice.dto.DiscountPredictionResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Optional;

/**
 * Клиент для вызова ML-сервиса ценообразования (forecast-service).
 * При недоступности сервиса возвращает Optional.empty() — вызывающий код
 * должен использовать fallback на правила.
 */
@Slf4j
@Component
public class DiscountMlClient {

    private final String mlServiceUrl;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public DiscountMlClient(
            @Value("${pricing.ml-service-url:http://localhost:8090}") String mlServiceUrl
    ) {
        this.mlServiceUrl = mlServiceUrl;
        this.objectMapper = new ObjectMapper()
                .disable(SerializationFeature.INDENT_OUTPUT)
                .setSerializationInclusion(JsonInclude.Include.ALWAYS);
        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        log.info("DiscountMlClient initialized. ML service URL: {}", mlServiceUrl);
    }

    /**
     * Запрашивает оптимальную скидку у ML-модели.
     *
     * @return Optional с ответом или empty при ошибке (fallback на правила)
     */
    @CircuitBreaker(name = "mlService", fallbackMethod = "predictDiscountFallback")
    public Optional<DiscountPredictionResponse> predictDiscount(DiscountPredictionRequest request) {
        try {
            String jsonBody = objectMapper.writeValueAsString(request);
            log.info("Calling ML service: {}", jsonBody);

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(mlServiceUrl + "/api/pricing/predict"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .timeout(Duration.ofSeconds(10))
                    .build();

            HttpResponse<String> httpResponse = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());

            if (httpResponse.statusCode() == 200) {
                DiscountPredictionResponse response = objectMapper.readValue(
                        httpResponse.body(), DiscountPredictionResponse.class);
                log.info("ML discount prediction: freshness={}% → optimal={}%",
                        request.getFreshnessPercentage(), response.getOptimalDiscount());
                return Optional.of(response);
            } else {
                log.warn("ML service returned {}: {}", httpResponse.statusCode(), httpResponse.body());
                return Optional.empty();
            }
        } catch (Exception e) {
            log.warn("ML-сервис недоступен, используем правила. Ошибка: {}", e.getMessage());
            return Optional.empty();
        }
    }

    public Optional<DiscountPredictionResponse> predictDiscountFallback(DiscountPredictionRequest request, Throwable t) {
        log.warn("Circuit Breaker открыт или вызов к ML упал (откат). Причина: {}", t.getMessage());
        return Optional.empty();
    }

}
