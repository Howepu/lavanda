package com.omstu.lavanda.finance.repository;

import com.omstu.lavanda.finance.model.Category;
import com.omstu.lavanda.finance.model.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {

    List<Category> findByCategoryType(TransactionType categoryType);

    List<Category> findByIsActiveTrueOrderBySortOrderAsc();

    List<Category> findByCategoryTypeAndIsActiveTrue(TransactionType categoryType);

    Optional<Category> findByName(String name);

    boolean existsByName(String name);

    Optional<Category> findByCode(String code);

    boolean existsByCode(String code);
}
