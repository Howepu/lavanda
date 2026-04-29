package com.omstu.lavanda.auth.model;

/**
 * Роли пользователей ERP-системы LAVANDA.
 * <ul>
 *   <li>ADMIN — полный доступ ко всем модулям</li>
 *   <li>MANAGER — заказы, сотрудники, склад, аналитика, скидки, букеты</li>
 *   <li>CASHIER — только POS-касса и работа с заказами</li>
 *   <li>FLORIST — сборка букетов и обработка оплаченных заказов</li>
 * </ul>
 */
public enum Role {
    ADMIN,
    MANAGER,
    CASHIER,
    FLORIST
}
