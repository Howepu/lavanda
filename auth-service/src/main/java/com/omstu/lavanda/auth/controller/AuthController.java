package com.omstu.lavanda.auth.controller;

import com.omstu.lavanda.auth.dto.*;
import com.omstu.lavanda.auth.dto.UpdateUserRequest;
import com.omstu.lavanda.auth.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Авторизация и управление пользователями")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    @Operation(summary = "Вход в систему", description = "Аутентификация по логину и паролю, возвращает JWT токены")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/register")
    @Operation(summary = "Регистрация пользователя", description = "Только для ADMIN — создание нового пользователя")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(authService.register(request));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Обновление токена", description = "Получение нового access token по refresh token")
    public ResponseEntity<AuthResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return ResponseEntity.ok(authService.refreshToken(request.getRefreshToken()));
    }

    @PostMapping("/logout")
    @Operation(summary = "Выход из системы", description = "Инвалидация refresh-токенов пользователя")
    public ResponseEntity<Map<String, String>> logout(Authentication authentication) {
        authService.logout(authentication.getName());
        return ResponseEntity.ok(Map.of("message", "Вы вышли из системы"));
    }

    @GetMapping("/me")
    @Operation(summary = "Текущий пользователь", description = "Информация о текущем аутентифицированном пользователе")
    public ResponseEntity<AuthResponse.UserDto> currentUser(Authentication authentication) {
        return ResponseEntity.ok(authService.getCurrentUser(authentication.getName()));
    }

    @PostMapping("/validate")
    @Operation(summary = "Валидация токена", description = "Проверяет валидность JWT и возвращает данные пользователя")
    public ResponseEntity<AuthResponse.UserDto> validateToken(@RequestBody Map<String, String> body) {
        String token = body.get("token");
        return ResponseEntity.ok(authService.validateToken(token));
    }

    @PutMapping("/password")
    @Operation(summary = "Смена пароля", description = "Смена пароля текущего пользователя")
    public ResponseEntity<Map<String, String>> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(authentication.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Пароль успешно изменён"));
    }

    @GetMapping("/users")
    @Operation(summary = "Список пользователей", description = "Только для ADMIN — список всех пользователей системы")
    public ResponseEntity<List<AuthResponse.UserDto>> getAllUsers() {
        return ResponseEntity.ok(authService.getAllUsers());
    }

    @PutMapping("/users/{id}")
    @Operation(summary = "Обновление пользователя", description = "Только для ADMIN — изменение данных пользователя")
    public ResponseEntity<AuthResponse.UserDto> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request) {
        return ResponseEntity.ok(authService.updateUser(id, request));
    }

    @DeleteMapping("/users/{id}")
    @Operation(summary = "Удаление пользователя", description = "Только для ADMIN — удаление пользователя из системы")
    public ResponseEntity<Map<String, String>> deleteUser(@PathVariable Long id) {
        authService.deleteUser(id);
        return ResponseEntity.ok(Map.of("message", "Пользователь удалён"));
    }
}
