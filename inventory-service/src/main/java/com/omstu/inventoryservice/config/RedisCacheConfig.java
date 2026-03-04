package com.omstu.inventoryservice.config;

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
 * Конфигурация Redis-кэширования для inventory-service.
 * <p>
 * Кэшируемые данные:
 *   • categories — категории товаров (TTL: 1 час, почти не меняется)
 *   • category-by-id — отдельная категория по ID (TTL: 30 мин)
 *   • products-by-category — товары по категории (TTL: 10 мин)
 */
@Configuration
@EnableCaching
public class RedisCacheConfig {

    @Bean
    public CacheManager cacheManager(RedisConnectionFactory connectionFactory) {
        RedisCacheConfiguration defaultConfig = RedisCacheConfiguration.defaultCacheConfig()
                .serializeKeysWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(new StringRedisSerializer()))
                .serializeValuesWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(new GenericJackson2JsonRedisSerializer()))
                .disableCachingNullValues()
                .prefixCacheNameWith("inventory-service:");

        Map<String, RedisCacheConfiguration> cacheConfigs = Map.of(
                "categories", defaultConfig.entryTtl(Duration.ofHours(1)),
                "category-by-id", defaultConfig.entryTtl(Duration.ofMinutes(30)),
                "products-by-category", defaultConfig.entryTtl(Duration.ofMinutes(10)),
                "product-by-id", defaultConfig.entryTtl(Duration.ofMinutes(15)),
                "floristic-products", defaultConfig.entryTtl(Duration.ofMinutes(10))
        );

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(defaultConfig.entryTtl(Duration.ofMinutes(15)))
                .withInitialCacheConfigurations(cacheConfigs)
                .transactionAware()
                .build();
    }
}
