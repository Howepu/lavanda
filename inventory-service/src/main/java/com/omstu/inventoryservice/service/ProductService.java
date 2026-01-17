package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.dto.ProductDto;
import com.omstu.inventoryservice.exception.ResourceNotFoundException;
import com.omstu.inventoryservice.mapper.ProductMapper;
import com.omstu.inventoryservice.model.Category;
import com.omstu.inventoryservice.model.Product;
import com.omstu.inventoryservice.model.ProductStatus;
import com.omstu.inventoryservice.repository.CategoryRepository;
import com.omstu.inventoryservice.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductMapper productMapper;

    @Transactional(readOnly = true)
    public List<ProductDto> getAllProducts() {
        return productMapper.toDtoList(productRepository.findAll());
    }

    @Transactional(readOnly = true)
    public Page<ProductDto> getAllProducts(Pageable pageable) {
        return productRepository.findAll(pageable).map(productMapper::toDto);
    }

    @Transactional(readOnly = true)
    public ProductDto getProductById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
        return productMapper.toDto(product);
    }

    @Transactional(readOnly = true)
    public ProductDto getProductByArticleNumber(String articleNumber) {
        Product product = productRepository.findByArticleNumber(articleNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with article number: " + articleNumber));
        return productMapper.toDto(product);
    }

    @Transactional(readOnly = true)
    public List<ProductDto> getProductsByCategory(Long categoryId) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));
        return productMapper.toDtoList(productRepository.findByCategory(category));
    }

    @Transactional(readOnly = true)
    public Page<ProductDto> getProductsByCategory(Long categoryId, Pageable pageable) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));
        return productRepository.findByCategory(category, pageable).map(productMapper::toDto);
    }

    @Transactional(readOnly = true)
    public List<ProductDto> getProductsByStatus(ProductStatus status) {
        return productMapper.toDtoList(productRepository.findByStatus(status));
    }

    @Transactional(readOnly = true)
    public Page<ProductDto> getProductsByCategoryAndPriceRange(
            Long categoryId, BigDecimal minPrice, BigDecimal maxPrice, Pageable pageable) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));
        return productRepository.findByCategoryAndPriceBetween(category, minPrice, maxPrice, pageable)
                .map(productMapper::toDto);
    }

    @Transactional
    public ProductDto createProduct(ProductDto productDto) {
        // Verify that the category exists
        if (productDto.getCategoryId() != null) {
            categoryRepository.findById(productDto.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + productDto.getCategoryId()));
        }
        
        // Check if the article number already exists
        if (productRepository.existsByArticleNumber(productDto.getArticleNumber())) {
            throw new IllegalArgumentException("Product with article number " + productDto.getArticleNumber() + " already exists");
        }

        Product product = productMapper.toEntity(productDto);
        // Set default product status based on quantity if not provided
        if (product.getStatus() == null) {
            product.setStatus(determineProductStatus(product.getQuantity()));
        }
        
        Product savedProduct = productRepository.save(product);
        return productMapper.toDto(savedProduct);
    }

    @Transactional
    public ProductDto updateProduct(Long id, ProductDto productDto) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));

        // Verify that the category exists if changing it
        if (productDto.getCategoryId() != null && 
            !productDto.getCategoryId().equals(product.getCategory().getId())) {
            categoryRepository.findById(productDto.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + productDto.getCategoryId()));
        }

        // Check if updating to an existing article number that's not the current product's
        if (productDto.getArticleNumber() != null && 
            !productDto.getArticleNumber().equals(product.getArticleNumber()) && 
            productRepository.existsByArticleNumber(productDto.getArticleNumber())) {
            throw new IllegalArgumentException("Product with article number " + productDto.getArticleNumber() + " already exists");
        }

        productMapper.updateProductFromDto(productDto, product);
        
        // Update status based on quantity if status is not provided
        if (productDto.getStatus() == null) {
            product.setStatus(determineProductStatus(product.getQuantity()));
        }

        Product updatedProduct = productRepository.save(product);
        return productMapper.toDto(updatedProduct);
    }

    @Transactional
    public void deleteProduct(Long id) {
        if (!productRepository.existsById(id)) {
            throw new ResourceNotFoundException("Product not found with id: " + id);
        }
        productRepository.deleteById(id);
    }
    
    @Transactional
    public ProductDto updateProductQuantity(Long id, Integer quantity) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
        
        product.setQuantity(quantity);
        product.setStatus(determineProductStatus(quantity));
        
        Product updatedProduct = productRepository.save(product);
        return productMapper.toDto(updatedProduct);
    }
    
    private ProductStatus determineProductStatus(Integer quantity) {
        if (quantity == null || quantity == 0) {
            return ProductStatus.OUT_OF_STOCK;
        } else if (quantity < 5) {
            return ProductStatus.LOW_STOCK;
        } else if (quantity < 3) {
            return ProductStatus.CRITICAL;
        } else {
            return ProductStatus.AVAILABLE;
        }
    }
}
