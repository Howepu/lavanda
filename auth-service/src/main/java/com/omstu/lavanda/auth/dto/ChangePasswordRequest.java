package com.omstu.lavanda.auth.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ChangePasswordRequest {

    @Size(min = 6, max = 100, message = "Пароль должен быть от 6 до 100 символов")
    private String currentPassword;

    @Size(min = 6, max = 100, message = "Новый пароль должен быть от 6 до 100 символов")
    private String newPassword;
}
