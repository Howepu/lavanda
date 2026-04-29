package com.omstu.bouquetservice.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.cache.CacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class CacheWarmupConfig {

    private final CacheManager cacheManager;

    @Bean
    @Profile("!test")
    public CommandLineRunner clearTemplateCacheOnStartup() {
        return args -> {
            try {
                // Очищаем все кэши шаблонов букетов при старте
                // чтобы гарантировать актуальность цен после миграций
                String[] cachesToClear = {
                    "bouquet-templates",
                    "bouquet-template-by-id",
                    "bouquet-top-selling",
                    "bouquet-top-rated"
                };

                for (String cacheName : cachesToClear) {
                    var cache = cacheManager.getCache(cacheName);
                    if (cache != null) {
                        cache.clear();
                        log.info("Очищен кэш: {}", cacheName);
                    }
                }
                log.info("Все кэши шаблонов букетов очищены при старте приложения");
            } catch (Exception e) {
                log.warn("Не удалось очистить кэши при старте: {}", e.getMessage());
            }
        };
    }
}
