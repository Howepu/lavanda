package com.omstu.inventoryservice.service;

import io.minio.*;
import io.minio.http.Method;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Сервис для загрузки, получения и удаления файлов из MinIO (S3-совместимое хранилище).
 *
 * <p>Используется для хранения изображений товаров, букетов и шаблонов.</p>
 * <p>Файлы сохраняются с уникальным UUID-именем для предотвращения конфликтов.</p>
 *
 * <h3>Операции:</h3>
 * <ul>
 *   <li>{@link #uploadFile(MultipartFile, String)} — загрузка файла</li>
 *   <li>{@link #getFileUrl(String)} — получение presigned URL для скачивания</li>
 *   <li>{@link #deleteFile(String)} — удаление файла</li>
 *   <li>{@link #getFile(String)} — получение потока файла</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class FileStorageService {

    private final MinioClient minioClient;

    @Value("${minio.bucket}")
    private String bucket;

    @Value("${minio.endpoint}")
    private String endpoint;

    /**
     * Загружает файл в MinIO.
     *
     * @param file     загружаемый файл
     * @param folder   подпапка (например, "products", "bouquets")
     * @return путь к файлу в хранилище (objectName)
     */
    public String uploadFile(MultipartFile file, String folder) {
        try {
            String originalFilename = file.getOriginalFilename();
            String extension = "";
            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            }

            String objectName = folder + "/" + UUID.randomUUID() + extension;

            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(bucket)
                            .object(objectName)
                            .stream(file.getInputStream(), file.getSize(), -1)
                            .contentType(file.getContentType())
                            .build()
            );

            log.info("Файл '{}' загружен как '{}'", originalFilename, objectName);
            return objectName;
        } catch (Exception e) {
            log.error("Ошибка загрузки файла: {}", e.getMessage());
            throw new RuntimeException("Не удалось загрузить файл: " + e.getMessage(), e);
        }
    }

    /**
     * Получает presigned URL для скачивания файла (действителен 7 дней).
     *
     * @param objectName путь к объекту в MinIO
     * @return presigned URL
     */
    public String getFileUrl(String objectName) {
        try {
            return minioClient.getPresignedObjectUrl(
                    GetPresignedObjectUrlArgs.builder()
                            .bucket(bucket)
                            .object(objectName)
                            .method(Method.GET)
                            .expiry(7, TimeUnit.DAYS)
                            .build()
            );
        } catch (Exception e) {
            log.error("Ошибка получения URL файла '{}': {}", objectName, e.getMessage());
            throw new RuntimeException("Не удалось получить URL файла", e);
        }
    }

    /**
     * Возвращает прямой URL к файлу (без presigned).
     *
     * @param objectName путь к объекту в MinIO
     * @return публичный URL
     */
    public String getDirectUrl(String objectName) {
        return endpoint + "/" + bucket + "/" + objectName;
    }

    /**
     * Удаляет файл из MinIO.
     *
     * @param objectName путь к объекту в MinIO
     */
    public void deleteFile(String objectName) {
        try {
            minioClient.removeObject(
                    RemoveObjectArgs.builder()
                            .bucket(bucket)
                            .object(objectName)
                            .build()
            );
            log.info("Файл '{}' удалён", objectName);
        } catch (Exception e) {
            log.error("Ошибка удаления файла '{}': {}", objectName, e.getMessage());
            throw new RuntimeException("Не удалось удалить файл", e);
        }
    }

    /**
     * Получает InputStream файла из MinIO.
     *
     * @param objectName путь к объекту в MinIO
     * @return поток данных файла
     */
    public InputStream getFile(String objectName) {
        try {
            return minioClient.getObject(
                    GetObjectArgs.builder()
                            .bucket(bucket)
                            .object(objectName)
                            .build()
            );
        } catch (Exception e) {
            log.error("Ошибка получения файла '{}': {}", objectName, e.getMessage());
            throw new RuntimeException("Не удалось получить файл", e);
        }
    }
}
