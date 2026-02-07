package com.omstu.lavanda.discount;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Главный класс приложения Discount Service для LAVANDA ERP
 * 
 * Сервис управления скидками и промокодами цветочной мастерской
 */
@SpringBootApplication
@EnableScheduling
public class DiscountServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(DiscountServiceApplication.class, args);
    }
}
