package com.omstu.inventoryservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO результата загрузки файла в MinIO.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FileUploadResponse {

    /** Путь к объекту в MinIO (e.g., "products/uuid.jpg") */
    private String objectName;

    /** Прямой URL к файлу */
    private String url;

    /** Оригинальное имя файла */
    private String originalFilename;

    /** MIME-тип */
    private String contentType;

    /** Размер в байтах */
    private long size;
}
