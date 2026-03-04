package com.omstu.lavanda.order.audit;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Аннотация для автоматического аудит-логирования через Spring AOP.
 *
 * <p>Применяется к методам сервисов, которые создают, обновляют или удаляют сущности.
 * AOP-аспект {@link AuditAspect} перехватывает вызовы и записывает в БД:</p>
 * <ul>
 *   <li>Тип действия (action)</li>
 *   <li>Тип сущности (entityType)</li>
 *   <li>Пользователя из SecurityContext</li>
 *   <li>Предыдущее и новое значение (JSON)</li>
 * </ul>
 *
 * <h3>Пример использования:</h3>
 * <pre>
 * {@literal @}Auditable(action = "CREATE", entityType = "ORDER")
 * public OrderDto createOrder(CreateOrderRequest request) { ... }
 * </pre>
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface Auditable {

    /** Тип действия: CREATE, UPDATE, DELETE, STATUS_CHANGE */
    String action();

    /** Тип сущности: ORDER, PRODUCT, BOUQUET, EMPLOYEE, DISCOUNT */
    String entityType();
}
