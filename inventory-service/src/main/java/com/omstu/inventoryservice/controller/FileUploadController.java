package com.omstu.inventoryservice.controller;

import com.omstu.inventoryservice.dto.FileUploadResponse;
import com.omstu.inventoryservice.service.FileStorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.List;
import java.util.stream.Collectors;

/**
 * REST-контроллер для загрузки и получения файлов (изображений) из MinIO.
 *
 * <p>Эндпоинты:</p>
 * <ul>
 *   <li>POST /api/upload         — загрузка одного файла</li>
 *   <li>POST /api/upload/batch   — загрузка нескольких файлов</li>
 *   <li>GET  /api/upload/url     — получение URL по objectName</li>
 *   <li>GET  /api/upload/download — скачивание файла</li>
 *   <li>DELETE /api/upload        — удаление файла</li>
 * </ul>
 */
@Slf4j
@RestController
@RequestMapping("/api/upload")
@RequiredArgsConstructor
@Tag(name = "Файловое хранилище", description = "Загрузка и управление изображениями (MinIO/S3)")
public class FileUploadController {

    private final FileStorageService fileStorageService;

    private static final List<String> ALLOWED_TYPES = List.of(
            "image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"
    );

    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Загрузить файл", description = "Загрузка одного изображения в MinIO")
    public ResponseEntity<FileUploadResponse> uploadFile(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "folder", defaultValue = "products") String folder
    ) {
        validateFile(file);

        String objectName = fileStorageService.uploadFile(file, folder);
        String url = fileStorageService.getDirectUrl(objectName);

        FileUploadResponse response = FileUploadResponse.builder()
                .objectName(objectName)
                .url(url)
                .originalFilename(file.getOriginalFilename())
                .contentType(file.getContentType())
                .size(file.getSize())
                .build();

        log.info("Файл загружен: {} → {}", file.getOriginalFilename(), objectName);
        return ResponseEntity.ok(response);
    }

    @PostMapping(value = "/batch", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Загрузить несколько файлов", description = "Пакетная загрузка изображений")
    public ResponseEntity<List<FileUploadResponse>> uploadFiles(
            @RequestParam("files") List<MultipartFile> files,
            @RequestParam(value = "folder", defaultValue = "products") String folder
    ) {
        files.forEach(this::validateFile);

        List<FileUploadResponse> responses = files.stream()
                .map(file -> {
                    String objectName = fileStorageService.uploadFile(file, folder);
                    String url = fileStorageService.getDirectUrl(objectName);
                    return FileUploadResponse.builder()
                            .objectName(objectName)
                            .url(url)
                            .originalFilename(file.getOriginalFilename())
                            .contentType(file.getContentType())
                            .size(file.getSize())
                            .build();
                })
                .collect(Collectors.toList());

        log.info("Загружено {} файлов", responses.size());
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/url")
    @Operation(summary = "Получить URL файла", description = "Presigned URL для скачивания (7 дней)")
    public ResponseEntity<String> getFileUrl(@RequestParam("objectName") String objectName) {
        String url = fileStorageService.getFileUrl(objectName);
        return ResponseEntity.ok(url);
    }

    @GetMapping("/download")
    @Operation(summary = "Скачать файл", description = "Прямое скачивание файла из MinIO")
    public ResponseEntity<InputStreamResource> downloadFile(@RequestParam("objectName") String objectName) {
        InputStream stream = fileStorageService.getFile(objectName);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + objectName + "\"")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(new InputStreamResource(stream));
    }

    @DeleteMapping
    @Operation(summary = "Удалить файл", description = "Удалить файл из MinIO по objectName")
    public ResponseEntity<Void> deleteFile(@RequestParam("objectName") String objectName) {
        fileStorageService.deleteFile(objectName);
        log.info("Файл удалён: {}", objectName);
        return ResponseEntity.noContent().build();
    }

    private void validateFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("Файл пуст");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("Файл слишком большой (макс. 10 MB)");
        }
        if (!ALLOWED_TYPES.contains(file.getContentType())) {
            throw new IllegalArgumentException(
                    "Недопустимый тип файла: " + file.getContentType() + ". Разрешены: " + ALLOWED_TYPES
            );
        }
    }
}
