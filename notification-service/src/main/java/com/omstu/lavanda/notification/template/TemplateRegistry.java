package com.omstu.lavanda.notification.template;

import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * Простой реестр шаблонов — коды и тексты заданы в коде, чтобы не тащить
 * внешние файлы и не усложнять деплой для демо. При желании легко вынести
 * в БД или в {@code resources/templates/*.txt}.
 */
@Component
public class TemplateRegistry {

    public static final String ORDER_CREATED = "ORDER_CREATED";
    public static final String ORDER_STATUS_CHANGED = "ORDER_STATUS_CHANGED";
        public static final String ORDER_READY = "ORDER_READY";
    public static final String ORDER_CANCELLED = "ORDER_CANCELLED";
    public static final String ORDER_ASSIGNED = "ORDER_ASSIGNED";
    public static final String BOUQUET_ASSEMBLED = "BOUQUET_ASSEMBLED";
    public static final String FRESHNESS_EXPIRED = "FRESHNESS_EXPIRED";
        public static final String FRESHNESS_ALERT = "FRESHNESS_ALERT";
        public static final String LOW_STOCK = "LOW_STOCK";

    private final Map<String, NotificationTemplate> templates = new HashMap<>();

    public TemplateRegistry() {
        add(new NotificationTemplate(
                ORDER_CREATED,
                "Заказ № {orderNumber} принят",
                "Здравствуйте! Ваш заказ № {orderNumber} успешно принят.\n" +
                        "Сумма: {totalPrice} ₽\n" +
                        "Мы уведомим вас, когда букет будет готов."
        ));
        add(new NotificationTemplate(
                ORDER_STATUS_CHANGED,
                "Заказ № {orderNumber}: {newStatus}",
                "Статус вашего заказа № {orderNumber} изменён: «{previousStatus}» → «{newStatus}».\n" +
                        "Отслеживание: {trackingUrl}"
        ));
        add(new NotificationTemplate(
                ORDER_READY,
                "Заказ № {orderNumber} готов",
                "Ваш заказ № {orderNumber} готов к выдаче.\n" +
                        "Мы ждём вас в салоне или передаём курьеру."
        ));
        add(new NotificationTemplate(
                ORDER_CANCELLED,
                "Заказ № {orderNumber} отменён",
                "К сожалению, ваш заказ № {orderNumber} был отменён. " +
                        "Если это произошло по ошибке — свяжитесь с нами."
        ));
        add(new NotificationTemplate(
                ORDER_ASSIGNED,
                "Новое задание: заказ № {orderNumber}",
                "Вам назначен заказ № {orderNumber}. Проверьте производственную доску."
        ));
        add(new NotificationTemplate(
                BOUQUET_ASSEMBLED,
                "Букет готов (заказ № {orderNumber})",
                "Ваш букет «{bouquetName}» по заказу № {orderNumber} собран и ожидает выдачи."
        ));
        add(new NotificationTemplate(
                FRESHNESS_EXPIRED,
                "Просрочена партия: {productName}",
                "Партия товара «{productName}» (остаток {quantity} шт) истекла. " +
                        "Требуется списание."
        ));
        add(new NotificationTemplate(
                FRESHNESS_ALERT,
                "Снижается свежесть: {productName}",
                "Партия «{productName}» перешла в статус {freshnessStatus}. " +
                        "Остаток {quantity} шт, нужна скидка или срочная продажа."
        ));
        add(new NotificationTemplate(
                LOW_STOCK,
                "Низкий остаток: {productName}",
                "Товар «{productName}»: остаток {currentQuantity} шт. " +
                        "Проверьте план закупки."
        ));
    }

    private void add(NotificationTemplate t) {
        templates.put(t.code(), t);
    }

    public Optional<NotificationTemplate> find(String code) {
        return Optional.ofNullable(templates.get(code));
    }
}
