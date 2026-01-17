package com.omstu.inventoryservice.repository;

import com.omstu.inventoryservice.model.Category;
import com.omstu.inventoryservice.model.Product;
import com.omstu.inventoryservice.model.ProductStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    Optional<Product> findByArticleNumber(String articleNumber);

    List<Product> findByCategory(Category category);
    
    Page<Product> findByCategory(Category category, Pageable pageable);
    
    List<Product> findByStatus(ProductStatus status);
    
    Page<Product> findByCategoryAndPriceBetween(
            Category category, BigDecimal minPrice, BigDecimal maxPrice, Pageable pageable);
    
    boolean existsByArticleNumber(String articleNumber);
}
