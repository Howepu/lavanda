package com.omstu.bouquetservice.repository;

import com.omstu.bouquetservice.model.BouquetIngredient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BouquetIngredientRepository extends JpaRepository<BouquetIngredient, Long> {

    List<BouquetIngredient> findByBouquetTemplateId(Long templateId);

    @Query("SELECT bi FROM BouquetIngredient bi WHERE bi.materialId = :materialId")
    List<BouquetIngredient> findByMaterialId(@Param("materialId") Long materialId);

    @Query("SELECT DISTINCT bi.materialId FROM BouquetIngredient bi WHERE bi.bouquetTemplate.id = :templateId")
    List<Long> findMaterialIdsByTemplateId(@Param("templateId") Long templateId);

    void deleteByBouquetTemplateId(Long templateId);
}

