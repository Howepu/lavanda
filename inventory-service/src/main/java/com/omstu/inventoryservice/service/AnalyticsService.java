package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.model.FloristicProduct;
import com.omstu.inventoryservice.model.ProductStatus;
import com.omstu.inventoryservice.repository.BouquetRepository;
import com.omstu.inventoryservice.repository.CategoryRepository;
import com.omstu.inventoryservice.repository.FloristicProductRepository;
import com.omstu.inventoryservice.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final ProductRepository productRepository;
    private final FloristicProductRepository floristicProductRepository;
    private final CategoryRepository categoryRepository;
    private final BouquetRepository bouquetRepository;

    @Transactional(readOnly = true)
    public Map<String, Integer> getInventoryStatusSummary() {
        Map<String, Integer> summary = new HashMap<>();
        
        long totalProducts = productRepository.count();
        summary.put("totalProducts", (int) totalProducts);
        
        long floristicProducts = floristicProductRepository.count();
        summary.put("floristicProducts", (int) floristicProducts);
        
        long lowStockProducts = productRepository.findByStatus(ProductStatus.LOW_STOCK).size();
        summary.put("lowStockProducts", (int) lowStockProducts);
        
        long criticalProducts = productRepository.findByStatus(ProductStatus.CRITICAL).size();
        summary.put("criticalProducts", (int) criticalProducts);
        
        long outOfStockProducts = productRepository.findByStatus(ProductStatus.OUT_OF_STOCK).size();
        summary.put("outOfStockProducts", (int) outOfStockProducts);
        
        long availableProducts = productRepository.findByStatus(ProductStatus.AVAILABLE).size();
        summary.put("availableProducts", (int) availableProducts);
        
        long totalCategories = categoryRepository.count();
        summary.put("totalCategories", (int) totalCategories);
        
        long floristicCategories = categoryRepository.findByIsFloristic(true).size();
        summary.put("floristicCategories", (int) floristicCategories);
        
        summary.put("totalBouquets", (int) bouquetRepository.count());
        
        summary.put("customBouquets", bouquetRepository.findByIsCustomTrue().size());
        
        return summary;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getFloristicProductAnalytics() {
        Map<String, Object> analytics = new HashMap<>();
        
        List<FloristicProduct> lowFreshness = floristicProductRepository.findByFreshnessDaysLessThanEqual(3);
        analytics.put("lowFreshnessCount", lowFreshness.size());
        
        List<FloristicProduct> seasonalProducts = floristicProductRepository.findByIsSeasonalTrue();
        analytics.put("seasonalProductsCount", seasonalProducts.size());
        
        List<FloristicProduct> lowStock = floristicProductRepository.findLowStockProducts();
        analytics.put("lowStockCount", lowStock.size());
        
        return analytics;
    }
    
    @Transactional(readOnly = true)
    public Map<String, BigDecimal> calculateInventoryValue() {
        Map<String, BigDecimal> values = new HashMap<>();
        
        // Считаем общую стоимость товаров
        BigDecimal totalValue = BigDecimal.ZERO;
        List<FloristicProduct> floristicProducts = floristicProductRepository.findAll();
        
        for (FloristicProduct product : floristicProducts) {
            BigDecimal quantity = new BigDecimal(product.getQuantity() != null ? product.getQuantity() : 0);
            BigDecimal price = product.getPrice() != null ? product.getPrice() : BigDecimal.ZERO;
            totalValue = totalValue.add(price.multiply(quantity));
        }
        
        values.put("totalInventoryValue", totalValue);
        
        // Можно добавить расчёт по категориям, сезонам и т.д.
        
        return values;
    }
    
    @Transactional(readOnly = true)
    public Map<String, Object> getBouquetProfitAnalytics() {
        Map<String, Object> analytics = new HashMap<>();
        
        // Здесь можно добавить расчет прибыльности букетов
        // На основе стоимости составляющих и продажной цены
        
        analytics.put("avgBouquetProfit", 25); // Пример - средняя прибыль в процентах
        analytics.put("topProfitableTemplates", List.of("Романтический", "Весенний"));
        
        return analytics;
    }
    
    @Transactional(readOnly = true)
    public BigDecimal calculateBouquetPrice(List<Long> productIds, List<Integer> quantities, 
                                           BigDecimal laborCost, BigDecimal markupPercentage) {
        if (productIds.size() != quantities.size() || productIds.isEmpty()) {
            throw new IllegalArgumentException("Product IDs and quantities must be non-empty and have the same size");
        }
        
        BigDecimal totalCost = BigDecimal.ZERO;
        
        // Считаем стоимость составляющих букета
        for (int i = 0; i < productIds.size(); i++) {
            var productId = productIds.get(i);
            var quantity = quantities.get(i);
            
            var product = productRepository.findById(productId)
                    .orElseThrow(() -> new IllegalArgumentException("Product not found with id: " + productId));
            
            BigDecimal price = product.getPrice() != null ? product.getPrice() : BigDecimal.ZERO;
            totalCost = totalCost.add(price.multiply(new BigDecimal(quantity)));
        }
        
        // Добавляем стоимость работы флориста
        totalCost = totalCost.add(laborCost);
        
        // Применяем наценку
        BigDecimal markupMultiplier = BigDecimal.ONE.add(markupPercentage.divide(new BigDecimal(100)));
        BigDecimal finalPrice = totalCost.multiply(markupMultiplier);
        
        return finalPrice;
    }
}
