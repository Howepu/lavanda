package com.omstu.lavanda.order.repository;

import com.omstu.lavanda.order.model.ProductionTask;
import com.omstu.lavanda.order.model.ProductionTaskStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductionTaskRepository extends JpaRepository<ProductionTask, Long> {

    @EntityGraph(attributePaths = {"order", "order.items"})
    List<ProductionTask> findByTaskStatusInOrderByDeliveryDateAsc(List<ProductionTaskStatus> statuses);

    @EntityGraph(attributePaths = {"order", "order.items"})
    Optional<ProductionTask> findByOrder_Id(Long orderId);
}