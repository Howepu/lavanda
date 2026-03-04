package com.omstu.inventoryservice.repository;

import com.omstu.inventoryservice.model.Bouquet;
import com.omstu.inventoryservice.model.BouquetTemplate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * @deprecated Продублировано в bouquet-service. Используйте bouquet-service API.
 */
@Deprecated(since = "1.1.0", forRemoval = true)
@Repository
public interface BouquetRepository extends JpaRepository<Bouquet, Long> {

    List<Bouquet> findByTemplate(BouquetTemplate template);
    
    Page<Bouquet> findByTemplate(BouquetTemplate template, Pageable pageable);
    
    List<Bouquet> findByIsCustomTrue();
    
    Page<Bouquet> findByIsCustomTrue(Pageable pageable);
    
    List<Bouquet> findByCreatedAtBetween(LocalDateTime start, LocalDateTime end);
    
    Page<Bouquet> findByTotalPriceBetween(BigDecimal minPrice, BigDecimal maxPrice, Pageable pageable);
}
