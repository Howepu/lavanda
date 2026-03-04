package com.omstu.lavanda.order.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO для настройки приложения.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AppSettingDto {

    private Long id;
    private String key;
    private String value;
    private String category;
    private String description;
    private String valueType;
}
