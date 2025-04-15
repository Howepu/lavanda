package com.omstu.lavanda.finance.repository;

import com.omstu.lavanda.finance.model.TaxRecord;
import com.omstu.lavanda.finance.model.TaxType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface TaxRecordRepository extends JpaRepository<TaxRecord, Long> {

    List<TaxRecord> findByTaxPeriod(String taxPeriod);

    List<TaxRecord> findByTaxTypeAndTaxPeriod(TaxType taxType, String taxPeriod);

    Optional<TaxRecord> findByTaxTypeAndTaxPeriodAndStatus(TaxType taxType, String taxPeriod, TaxRecord.TaxStatus status);

    List<TaxRecord> findByStatus(TaxRecord.TaxStatus status);

    @Query("SELECT COALESCE(SUM(t.taxAmount), 0) FROM TaxRecord t WHERE t.taxPeriod = :period AND t.status = 'PAID'")
    BigDecimal sumPaidTaxesForPeriod(@Param("period") String period);

    @Query("SELECT COALESCE(SUM(t.taxAmount), 0) FROM TaxRecord t WHERE t.taxPeriod = :period AND t.status IN ('PENDING', 'OVERDUE')")
    BigDecimal sumPendingTaxesForPeriod(@Param("period") String period);

    @Query("SELECT COALESCE(SUM(t.taxAmount), 0) FROM TaxRecord t WHERE t.taxType = :type AND t.taxPeriod BETWEEN :startPeriod AND :endPeriod")
    BigDecimal sumByTaxTypeAndPeriodRange(@Param("type") TaxType type, @Param("startPeriod") String startPeriod, @Param("endPeriod") String endPeriod);

    List<TaxRecord> findByDueDateBeforeAndStatusNot(java.time.LocalDate date, TaxRecord.TaxStatus status);
}
