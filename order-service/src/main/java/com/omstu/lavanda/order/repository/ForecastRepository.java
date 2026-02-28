package com.omstu.lavanda.order.repository;

import com.omstu.lavanda.order.model.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Репозиторий для запросов агрегированных данных продаж (прогнозирование спроса)
 */
@Repository
public interface ForecastRepository extends JpaRepository<Order, Long> {

    /**
     * Агрегированные данные продаж по дням
     */
    @Query(value = "SELECT DATE(o.created_at) as sale_date, " +
            "COUNT(*) as order_count, " +
            "COALESCE(SUM(o.final_amount), 0) as total_revenue " +
            "FROM orders o " +
            "WHERE o.status NOT IN ('CANCELLED', 'RETURNED') " +
            "AND o.created_at BETWEEN :startDate AND :endDate " +
            "GROUP BY DATE(o.created_at) " +
            "ORDER BY sale_date", nativeQuery = true)
    List<Object[]> getDailySalesAggregation(@Param("startDate") LocalDateTime startDate,
                                            @Param("endDate") LocalDateTime endDate);

    /**
     * Агрегированные продажи по товарам за день
     */
    @Query(value = "SELECT DATE(o.created_at) as sale_date, " +
            "oi.product_id, oi.product_name, oi.product_type, " +
            "COALESCE(SUM(oi.quantity), 0) as total_quantity, " +
            "COALESCE(SUM(oi.total_price), 0) as total_revenue, " +
            "COUNT(DISTINCT o.id) as order_count " +
            "FROM orders o JOIN order_items oi ON o.id = oi.order_id " +
            "WHERE o.status NOT IN ('CANCELLED', 'RETURNED') " +
            "AND o.created_at BETWEEN :startDate AND :endDate " +
            "GROUP BY DATE(o.created_at), oi.product_id, oi.product_name, oi.product_type " +
            "ORDER BY sale_date", nativeQuery = true)
    List<Object[]> getDailyProductSalesAggregation(@Param("startDate") LocalDateTime startDate,
                                                   @Param("endDate") LocalDateTime endDate);

    /**
     * Список уникальных товаров, которые продавались за период
     */
    @Query(value = "SELECT DISTINCT oi.product_id, oi.product_name, oi.product_type " +
            "FROM orders o JOIN order_items oi ON o.id = oi.order_id " +
            "WHERE o.status NOT IN ('CANCELLED', 'RETURNED') " +
            "AND oi.product_type = 'FLOWER' " +
            "AND o.created_at BETWEEN :startDate AND :endDate " +
            "ORDER BY oi.product_name", nativeQuery = true)
    List<Object[]> getDistinctSoldProducts(@Param("startDate") LocalDateTime startDate,
                                           @Param("endDate") LocalDateTime endDate);
}
