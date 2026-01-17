package com.omstu.inventoryservice.repository;

import com.omstu.inventoryservice.model.Category;
import com.omstu.inventoryservice.model.FloristicProduct;
import com.omstu.inventoryservice.model.MeasurementUnit;
import com.omstu.inventoryservice.model.Season;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FloristicProductRepository extends JpaRepository<FloristicProduct, Long>, JpaSpecificationExecutor<FloristicProduct> {

    List<FloristicProduct> findBySeason(Season season);
    
    Page<FloristicProduct> findBySeason(Season season, Pageable pageable);
    
    List<FloristicProduct> findByIsSeasonalTrue();
    
    Page<FloristicProduct> findByCategoryAndMeasurementUnit(
            Category category, MeasurementUnit measurementUnit, Pageable pageable);
    
    @Query("SELECT fp FROM FloristicProduct fp WHERE fp.quantity <= fp.minStock")
    List<FloristicProduct> findLowStockProducts();
    
    @Query("SELECT fp FROM FloristicProduct fp WHERE fp.freshnessDays <= :days")
    List<FloristicProduct> findByFreshnessDaysLessThanEqual(Integer days);
    
    // Добавлены недостающие методы
    Optional<FloristicProduct> findByArticleNumber(String articleNumber);
    
    boolean existsByArticleNumber(String articleNumber);
}
