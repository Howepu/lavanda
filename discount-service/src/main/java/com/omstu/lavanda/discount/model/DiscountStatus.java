package com.omstu.lavanda.discount.model;

/**
 * Статус скидки
 */
public enum DiscountStatus {
    /**
     * Активная скидка
     */
    ACTIVE,
    
    /**
     * Приостановленная скидка
     */
    PAUSED,
    
    /**
     * Запланированная скидка (ещё не началась)
     */
    SCHEDULED,
    
    /**
     * Завершённая скидка (истёк срок действия)
     */
    EXPIRED,
    
    /**
     * Исчерпан лимит использований
     */
    EXHAUSTED
}
