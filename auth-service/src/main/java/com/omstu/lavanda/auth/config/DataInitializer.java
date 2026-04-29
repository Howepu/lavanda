package com.omstu.lavanda.auth.config;

import com.omstu.lavanda.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;

/**
 * 
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
public class DataInitializer {

    private final PasswordEncoder passwordEncoder;

    @Bean
    public CommandLineRunner initDefaultUsers(UserRepository userRepository) {
        return args -> {
            // Обновляем пароли для пользователей из Liquibase миграции (хеши могли быть заглушечными)
            updatePasswordIfNeeded(userRepository, "admin", "admin123");
            updatePasswordIfNeeded(userRepository, "manager", "manager123");
            updatePasswordIfNeeded(userRepository, "cashier", "cashier123");
            updatePasswordIfNeeded(userRepository, "florist", "florist123");
            updateFloristsPasswords(userRepository, "florist123");

            log.info("=== Дефолтные учётные записи ===");
            log.info("  admin    / admin123    (ADMIN)");
            log.info("  manager  / manager123  (MANAGER)");
            log.info("  cashier  / cashier123  (CASHIER)");
        };
    }

    private void updatePasswordIfNeeded(UserRepository userRepository, String username, String rawPassword) {
        userRepository.findByUsername(username).ifPresent(user -> {
            if (!passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
                user.setPasswordHash(passwordEncoder.encode(rawPassword));
                userRepository.save(user);
                log.info("Обновлён пароль для пользователя: {}", username);
            }
        });
    }

    private void updateFloristsPasswords(UserRepository userRepository, String rawPassword) {
        List<String> floristUsernames = List.of(
                "anna.smirnova",
                "maria.ivanova",
                "natalia.fedorova",
                "svetlana.orlova",
                "irina.belova",
                "tatyana.novikova",
                "viktoria.zakharova"
        );

        floristUsernames.forEach(username -> updatePasswordIfNeeded(userRepository, username, rawPassword));
    }
}
