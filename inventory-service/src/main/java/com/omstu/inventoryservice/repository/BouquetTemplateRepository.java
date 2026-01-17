package com.omstu.inventoryservice.repository;

import com.omstu.inventoryservice.model.BouquetTemplate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BouquetTemplateRepository extends JpaRepository<BouquetTemplate, Long> {

    List<BouquetTemplate> findByNameContainingIgnoreCase(String name);
    
    Page<BouquetTemplate> findByNameContainingIgnoreCase(String name, Pageable pageable);
    
    @Query("SELECT bt FROM BouquetTemplate bt ORDER BY bt.rating DESC")
    List<BouquetTemplate> findTopRatedTemplates(Pageable pageable);
}
