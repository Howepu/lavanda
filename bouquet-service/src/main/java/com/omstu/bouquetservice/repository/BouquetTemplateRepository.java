package com.omstu.bouquetservice.repository;

import com.omstu.bouquetservice.model.BouquetTemplate;
import com.omstu.bouquetservice.model.Season;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface BouquetTemplateRepository extends JpaRepository<BouquetTemplate, Long> {

    Optional<BouquetTemplate> findByArticleNumber(String articleNumber);

    Page<BouquetTemplate> findByIsActiveTrue(Pageable pageable);

    Page<BouquetTemplate> findByCategoryId(Long categoryId, Pageable pageable);

    Page<BouquetTemplate> findByCategoryIdAndIsActiveTrue(Long categoryId, Pageable pageable);

    List<BouquetTemplate> findBySeasonAndIsActiveTrue(Season season);

    List<BouquetTemplate> findByIsSeasonalTrueAndIsActiveTrue();

    @Query("SELECT t FROM BouquetTemplate t WHERE t.isActive = true ORDER BY t.salesCount DESC")
    List<BouquetTemplate> findTopSelling(Pageable pageable);

    @Query("SELECT t FROM BouquetTemplate t WHERE t.isActive = true ORDER BY t.rating DESC")
    List<BouquetTemplate> findTopRated(Pageable pageable);

    @Query("SELECT t FROM BouquetTemplate t WHERE t.isActive = true AND t.basePrice BETWEEN :minPrice AND :maxPrice")
    Page<BouquetTemplate> findByPriceRange(@Param("minPrice") BigDecimal minPrice,
                                            @Param("maxPrice") BigDecimal maxPrice,
                                            Pageable pageable);

    @Query("SELECT t FROM BouquetTemplate t WHERE t.isActive = true AND " +
           "(LOWER(t.name) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(t.description) LIKE LOWER(CONCAT('%', :query, '%')))")
    Page<BouquetTemplate> search(@Param("query") String query, Pageable pageable);

    @Query("SELECT COUNT(t) FROM BouquetTemplate t WHERE t.category.id = :categoryId")
    long countByCategoryId(@Param("categoryId") Long categoryId);

    boolean existsByArticleNumber(String articleNumber);
}

