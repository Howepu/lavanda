package com.omstu.bouquetservice.config;

import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.StringRedisSerializer;

import java.time.Duration;
import java.util.Map;

/**
 * Конфигурация Redis-кэширования для bouquet-service.
 * <p>
 * Кэшируемые данные:
 *   • bouquet-templates — каталог шаблонов букетов (TTL: 30 мин, редко меняется)
 *   • bouquet-categories — категории букетов (TTL: 1 час, почти не меняется)
 *   • bouquet-template-by-id — отдельный шаблон по ID (TTL: 15 мин)
 */
@Configuration
@EnableCaching
public class RedisCacheConfig {

    @Bean
    public CacheManager cacheManager(RedisConnectionFactory connectionFactory) {
        // Сериализация значений как JSON для удобной отладки в Redis CLI
        RedisCacheConfiguration defaultConfig = RedisCacheConfiguration.defaultCacheConfig()
                .serializeKeysWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(new StringRedisSerializer()))
                .serializeValuesWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(new GenericJackson2JsonRedisSerializer()))
                .disableCachingNullValues()
                .prefixCacheNameWith("bouquet-service:");

        // Индивидуальные TTL для каждого кэша
        Map<String, RedisCacheConfiguration> cacheConfigs = Map.of(
                "bouquet-templates", defaultConfig.entryTtl(Duration.ofMinutes(30)),
                "bouquet-template-by-id", defaultConfig.entryTtl(Duration.ofMinutes(15)),
                "bouquet-categories", defaultConfig.entryTtl(Duration.ofHours(1)),
                "bouquet-categories-active", defaultConfig.entryTtl(Duration.ofHours(1)),
                "bouquet-top-selling", defaultConfig.entryTtl(Duration.ofMinutes(10)),
                "bouquet-top-rated", defaultConfig.entryTtl(Duration.ofMinutes(10))
        );

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(defaultConfig.entryTtl(Duration.ofMinutes(15)))
                .withInitialCacheConfigurations(cacheConfigs)
                .transactionAware()
                .build();
    }
}
