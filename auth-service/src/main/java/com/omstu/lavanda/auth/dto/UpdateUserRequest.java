package com.omstu.lavanda.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateUserRequest {

    @NotBlank(message = "Имя пользователя обязательно")
    @Size(min = 3, max = 50, message = "Имя пользователя должно быть от 3 до 50 символов")
    private String username;

    @NotBlank(message = "Email обязателен")
    @Email(message = "Некорректный email")
    private String email;

    @Size(min = 6, max = 100, message = "Пароль должен быть от 6 до 100 символов")
    private String password; // Опционально - если не указан, не меняем

    @NotBlank(message = "Полное имя обязательно")
    private String fullName;

    @NotBlank(message = "Роль обязательна")
    private String role;

    private Boolean isActive; // Опционально - статус активности
}
