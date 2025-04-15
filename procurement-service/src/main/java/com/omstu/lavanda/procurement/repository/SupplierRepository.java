package com.omstu.lavanda.procurement.repository;

import com.omstu.lavanda.procurement.model.Supplier;
import com.omstu.lavanda.procurement.model.SupplierStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, Long> {

    List<Supplier> findByStatus(SupplierStatus status);

    List<Supplier> findByStatusOrderByRatingDesc(SupplierStatus status);

    Optional<Supplier> findByName(String name);

    Optional<Supplier> findByInn(String inn);

    List<Supplier> findByCategory(String category);

    boolean existsByName(String name);

    boolean existsByInn(String inn);
}
