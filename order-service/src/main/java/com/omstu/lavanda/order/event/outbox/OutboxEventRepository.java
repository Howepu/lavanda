package com.omstu.lavanda.order.event.outbox;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface OutboxEventRepository extends JpaRepository<OutboxEvent, UUID> {
    
    List<OutboxEvent> findByProcessedFalseOrderByCreatedAtAsc();

    @Modifying
    @Query("UPDATE OutboxEvent o SET o.processed = true WHERE o.id IN :ids")
    void markAsProcessed(List<UUID> ids);
}