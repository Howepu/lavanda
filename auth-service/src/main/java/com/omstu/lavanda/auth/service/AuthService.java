package com.omstu.lavanda.auth.service;

import com.omstu.lavanda.auth.dto.*;
import com.omstu.lavanda.auth.dto.UpdateUserRequest;
import com.omstu.lavanda.auth.model.RefreshToken;
import com.omstu.lavanda.auth.model.Role;
import com.omstu.lavanda.auth.model.User;
import com.omstu.lavanda.auth.repository.RefreshTokenRepository;
import com.omstu.lavanda.auth.repository.UserRepository;
import com.omstu.lavanda.auth.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuthenticationManager authenticationManager;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public AuthResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
            );
        } catch (BadCredentialsException e) {
            throw new RuntimeException("Неверное имя пользователя или пароль");
        }

        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Пользователь не найден"));

        if (!user.getIsActive()) {
            throw new RuntimeException("Аккаунт заблокирован");
        }

        // Обновляем время последнего входа
        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        return generateTokens(user);
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Имя пользователя уже занято");
        }

        String email = (request.getEmail() != null && !request.getEmail().isBlank())
                ? request.getEmail()
                : request.getUsername() + "@lavanda.local";

        if (!email.endsWith("@lavanda.local") && userRepository.existsByEmail(email)) {
            throw new RuntimeException("Email уже зарегистрирован");
        }

        Role role = Role.CASHIER; // По умолчанию — кассир
        if (request.getRole() != null) {
            try {
                role = Role.valueOf(request.getRole().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new RuntimeException("Недопустимая роль: " + request.getRole());
            }
        }

        User user = User.builder()
                .username(request.getUsername())
                .email(email)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .role(role)
                .isActive(true)
                .build();

        userRepository.save(user);
        log.info("Зарегистрирован пользователь: {} с ролью {}", user.getUsername(), user.getRole());

        return generateTokens(user);
    }

    @Transactional
    public AuthResponse refreshToken(String refreshTokenStr) {
        if (!jwtTokenProvider.validateToken(refreshTokenStr)) {
            throw new RuntimeException("Невалидный refresh token");
        }

        RefreshToken storedToken = refreshTokenRepository.findByToken(refreshTokenStr)
                .orElseThrow(() -> new RuntimeException("Refresh token не найден"));

        if (storedToken.isExpired()) {
            refreshTokenRepository.delete(storedToken);
            throw new RuntimeException("Refresh token истёк");
        }

        User user = storedToken.getUser();

        // Удаляем старый refresh token
        refreshTokenRepository.delete(storedToken);

        return generateTokens(user);
    }

    @Transactional
    public void logout(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Пользователь не найден"));
        refreshTokenRepository.deleteByUserId(user.getId());
        log.info("Пользователь {} вышел из системы", username);
    }

    public AuthResponse.UserDto getCurrentUser(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Пользователь не найден"));

        return AuthResponse.UserDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole().name())
                .build();
    }

    public List<AuthResponse.UserDto> getAllUsers() {
        return userRepository.findAll().stream()
                .map(u -> AuthResponse.UserDto.builder()
                        .id(u.getId())
                        .username(u.getUsername())
                        .email(u.getEmail())
                        .fullName(u.getFullName())
                        .role(u.getRole().name())
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional
    public void changePassword(String username, ChangePasswordRequest request) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Пользователь не найден"));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new RuntimeException("Текущий пароль неверный");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        // Инвалидируем все refresh-токены
        refreshTokenRepository.deleteByUserId(user.getId());
        log.info("Пароль изменён для пользователя: {}", username);
    }

    @Transactional
    public AuthResponse.UserDto validateToken(String token) {
        if (!jwtTokenProvider.validateToken(token)) {
            throw new RuntimeException("Невалидный токен");
        }

        String username = jwtTokenProvider.getUsernameFromToken(token);
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Пользователь не найден"));

        return AuthResponse.UserDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole().name())
                .build();
    }

    @Transactional
    public AuthResponse.UserDto updateUser(Long id, UpdateUserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Пользователь не найден"));

        // Проверяем, не занято ли имя другим пользователем
        if (!user.getUsername().equals(request.getUsername()) &&
            userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Имя пользователя уже занято");
        }

        // Обновляем email только если он указан и не пустой
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            if (!user.getEmail().equals(request.getEmail()) &&
                !request.getEmail().endsWith("@lavanda.local") &&
                userRepository.existsByEmail(request.getEmail())) {
                throw new RuntimeException("Email уже зарегистрирован");
            }
            user.setEmail(request.getEmail());
        }

        user.setUsername(request.getUsername());
        user.setFullName(request.getFullName());

        // Обновляем роль если указана
        if (request.getRole() != null) {
            try {
                user.setRole(Role.valueOf(request.getRole().toUpperCase()));
            } catch (IllegalArgumentException e) {
                throw new RuntimeException("Недопустимая роль: " + request.getRole());
            }
        }

        // Обновляем пароль если указан
        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        }

        // Обновляем статус если указан
        if (request.getIsActive() != null) {
            user.setIsActive(request.getIsActive());
        }

        userRepository.save(user);
        log.info("Обновлён пользователь: {}", user.getUsername());

        return AuthResponse.UserDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole().name())
                .build();
    }

    @Transactional
    public void deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Пользователь не найден"));

        // Удаляем все refresh токены
        refreshTokenRepository.deleteByUserId(user.getId());

        // Удаляем пользователя
        userRepository.delete(user);
        log.info("Удалён пользователь: {}", user.getUsername());
    }

    // ==================== Private Methods ====================

    private AuthResponse generateTokens(User user) {
        String accessToken = jwtTokenProvider.generateAccessToken(
                user.getUsername(), user.getRole().name(), user.getId());
        String refreshTokenStr = jwtTokenProvider.generateRefreshToken(user.getUsername());

        // Удаляем старые refresh-токены
        refreshTokenRepository.deleteByUserId(user.getId());

        // Сохраняем новый refresh token
        RefreshToken refreshToken = RefreshToken.builder()
                .token(refreshTokenStr)
                .user(user)
                .expiresAt(LocalDateTime.now().plusDays(7))
                .build();
        refreshTokenRepository.save(refreshToken);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshTokenStr)
                .tokenType("Bearer")
                .expiresIn(jwtTokenProvider.getAccessTokenExpiration() / 1000)
                .user(AuthResponse.UserDto.builder()
                        .id(user.getId())
                        .username(user.getUsername())
                        .email(user.getEmail())
                        .fullName(user.getFullName())
                        .role(user.getRole().name())
                        .build())
                .build();
    }
}
