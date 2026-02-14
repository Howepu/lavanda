package com.omstu.bouquetservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.transaction.annotation.EnableTransactionManagement;

/**
 * Главный класс Bouquet Management Service для LAVANDA ERP
 * Управление букетами, шаблонами и рецептурой
 */
@SpringBootApplication
@EnableJpaRepositories
@EnableTransactionManagement
public class BouquetServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(BouquetServiceApplication.class, args);
    }
}

