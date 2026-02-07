package com.omstu.lavanda.discount.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * Конфигурация OpenAPI/Swagger для Discount Service
 */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI discountServiceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("LAVANDA Discount Service API")
                        .description("API для управления скидками и промокодами в цветочной мастерской LAVANDA")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("LAVANDA Team")
                                .email("dev@lavanda.ru")
                                .url("https://lavanda.ru"))
                        .license(new License()
                                .name("Proprietary")
                                .url("https://lavanda.ru/license")))
                .servers(List.of(
                        new Server()
                                .url("http://localhost:8084/discount-service")
                                .description("Local Development Server")));
    }
}
