package com.omstu.lavanda.notification.template;

/**
 * Описание шаблона уведомления: идентификатор, тема и текст с плейсхолдерами
 * вида {@code {key}}. Рендерятся простой подстановкой (см. TemplateRenderer).
 *
 * <p>Зачем отдельный тип, а не Thymeleaf: демо-сценарий компактнее, и шаблонов
 * пока мало. При росте — легко заменить на {@code spring-boot-starter-thymeleaf}.</p>
 */
public record NotificationTemplate(String code, String subject, String body) {
}
