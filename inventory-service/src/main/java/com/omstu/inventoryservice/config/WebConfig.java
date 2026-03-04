package com.omstu.inventoryservice.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Конфигурация веб-слоя.
 * CORS настройки перенесены в SecurityConfig.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {
}
