package com.omstu.bouquetservice.repository;

import com.omstu.bouquetservice.model.BouquetCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BouquetCategoryRepository extends JpaRepository<BouquetCategory, Long> {

    Optional<BouquetCategory> findByName(String name);

    List<BouquetCategory> findByIsActiveTrueOrderBySortOrderAsc();

    @Query("SELECT c FROM BouquetCategory c ORDER BY c.sortOrder ASC")
    List<BouquetCategory> findAllOrderBySortOrder();

    boolean existsByName(String name);
}

