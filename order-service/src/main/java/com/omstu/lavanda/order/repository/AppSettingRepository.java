package com.omstu.lavanda.order.repository;

import com.omstu.lavanda.order.model.AppSetting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Репозиторий для работы с настройками приложения.
 */
@Repository
public interface AppSettingRepository extends JpaRepository<AppSetting, Long> {

    Optional<AppSetting> findByKey(String key);

    List<AppSetting> findByCategoryOrderByKeyAsc(String category);

    List<AppSetting> findAllByOrderByCategoryAscKeyAsc();

    boolean existsByKey(String key);

    void deleteByKey(String key);
}
