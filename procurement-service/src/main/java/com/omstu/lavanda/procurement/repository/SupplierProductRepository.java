package com.omstu.lavanda.procurement.repository;

import com.omstu.lavanda.procurement.model.SupplierProduct;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupplierProductRepository extends JpaRepository<SupplierProduct, Long> {

    List<SupplierProduct> findBySupplierId(Long supplierId);

    List<SupplierProduct> findBySupplierIdAndAvailableTrue(Long supplierId);

    List<SupplierProduct> findByCategory(String category);

    @Query("SELECT sp FROM SupplierProduct sp WHERE sp.supplier.id = :supplierId AND sp.available = true AND sp.price = (SELECT MIN(sp2.price) FROM SupplierProduct sp2 WHERE sp2.name = sp.name AND sp2.available = true)")
    List<SupplierProduct> findBestPricesBySupplier(@Param("supplierId") Long supplierId);

    @Query("SELECT sp FROM SupplierProduct sp WHERE sp.name LIKE %:name% AND sp.available = true")
    List<SupplierProduct> searchByName(@Param("name") String name);

    List<SupplierProduct> findByInternalProductId(Long internalProductId);

    List<SupplierProduct> findByIsPreferableTrue();
}
