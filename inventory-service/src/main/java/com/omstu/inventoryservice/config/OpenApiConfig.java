package com.omstu.inventoryservice.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * Конфигурация OpenAPI/Swagger для Inventory Service
 */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("LAVANDA Inventory Management API")
                        .version("1.0.0")
                        .description("REST API для управления инвентарём цветочной мастерской LAVANDA. " +
                                "Включает управление цветами, материалами, букетами и шаблонами.")
                        .contact(new Contact()
                                .name("LAVANDA Development Team")
                                .email("dev@lavanda.ru"))
                        .license(new License()
                                .name("Apache 2.0")
                                .url("https://www.apache.org/licenses/LICENSE-2.0")))
                .servers(List.of(
                        new Server()
                                .url("http://localhost:8082/inventory-service")
                                .description("Local Development Server")));
    }
}
