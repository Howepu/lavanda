package com.omstu.lavanda.order.service;

import com.omstu.lavanda.order.dto.AppSettingDto;
import com.omstu.lavanda.order.model.AppSetting;
import com.omstu.lavanda.order.repository.AppSettingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Сервис для управления настройками приложения.
 *
 * <p>Заменяет localStorage — все настройки хранятся в PostgreSQL
 * и доступны всем авторизованным пользователям (ADMIN).</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SettingsService {

    private final AppSettingRepository settingRepository;

    /**
     * Получить все настройки, сгруппированные по категории.
     */
    public Map<String, List<AppSettingDto>> getAllGrouped() {
        List<AppSetting> all = settingRepository.findAllByOrderByCategoryAscKeyAsc();
        return all.stream()
                .map(this::toDto)
                .collect(Collectors.groupingBy(
                        AppSettingDto::getCategory,
                        LinkedHashMap::new,
                        Collectors.toList()
                ));
    }

    /**
     * Получить все настройки как плоский map (key → value).
     */
    public Map<String, String> getAllFlat() {
        return settingRepository.findAllByOrderByCategoryAscKeyAsc().stream()
                .collect(Collectors.toMap(AppSetting::getKey, s -> s.getValue() != null ? s.getValue() : ""));
    }

    /**
     * Получить настройки по категории.
     */
    public List<AppSettingDto> getByCategory(String category) {
        return settingRepository.findByCategoryOrderByKeyAsc(category).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Получить значение по ключу.
     */
    public String getValue(String key) {
        return settingRepository.findByKey(key)
                .map(AppSetting::getValue)
                .orElse(null);
    }

    /**
     * Обновить одну настройку.
     */
    @Transactional
    public AppSettingDto updateSetting(String key, String value) {
        AppSetting setting = settingRepository.findByKey(key)
                .orElseThrow(() -> new RuntimeException("Настройка не найдена: " + key));
        setting.setValue(value);
        AppSetting saved = settingRepository.save(setting);
        log.info("Настройка '{}' обновлена на '{}'", key, value);
        return toDto(saved);
    }

    /**
     * Массовое обновление настроек (key → value map).
     */
    @Transactional
    public Map<String, String> updateBatch(Map<String, String> settings) {
        settings.forEach((key, value) -> {
            settingRepository.findByKey(key).ifPresent(s -> {
                s.setValue(value);
                settingRepository.save(s);
            });
        });
        log.info("Обновлено {} настроек", settings.size());
        return getAllFlat();
    }

    /**
     * Создать новую настройку.
     */
    @Transactional
    public AppSettingDto createSetting(AppSettingDto dto) {
        if (settingRepository.existsByKey(dto.getKey())) {
            throw new RuntimeException("Настройка с ключом '" + dto.getKey() + "' уже существует");
        }
        AppSetting setting = AppSetting.builder()
                .key(dto.getKey())
                .value(dto.getValue())
                .category(dto.getCategory())
                .description(dto.getDescription())
                .valueType(dto.getValueType() != null ? dto.getValueType() : "string")
                .build();
        return toDto(settingRepository.save(setting));
    }

    private AppSettingDto toDto(AppSetting entity) {
        return AppSettingDto.builder()
                .id(entity.getId())
                .key(entity.getKey())
                .value(entity.getValue())
                .category(entity.getCategory())
                .description(entity.getDescription())
                .valueType(entity.getValueType())
                .build();
    }
}
