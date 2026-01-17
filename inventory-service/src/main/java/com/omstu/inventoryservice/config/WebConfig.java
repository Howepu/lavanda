package com.omstu.inventoryservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;
import java.util.Collections;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOrigins("http://localhost:3000", "https://lavanda-front.vercel.app")
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(3600);
    }

    @Bean
    public CorsFilter corsFilter() {
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        CorsConfiguration config = new CorsConfiguration();
        
        // Разрешенные источники запросов
        config.setAllowedOrigins(Arrays.asList("http://localhost:3000", "https://lavanda-front.vercel.app"));
        
        // Разрешаем отправлять любые заголовки
        config.setAllowedHeaders(Collections.singletonList("*"));
        
        // Разрешенные HTTP методы
        config.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        
        // Разрешаем отправку куков и заголовков авторизации
        config.setAllowCredentials(true);
        
        // Кеширование CORS информации на 1 час (3600 секунд)
        config.setMaxAge(3600L);
        
        // Применяем эту конфигурацию ко всем путям
        source.registerCorsConfiguration("/**", config);
        
        return new CorsFilter(source);
    }
}
