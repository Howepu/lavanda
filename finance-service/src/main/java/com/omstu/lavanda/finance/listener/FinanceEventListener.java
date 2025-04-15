package com.omstu.lavanda.finance.listener;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.omstu.lavanda.finance.config.KafkaConfig;
import com.omstu.lavanda.finance.dto.event.InventoryWriteOffEvent;
import com.omstu.lavanda.finance.dto.event.OrderEvent;
import com.omstu.lavanda.finance.dto.event.ProcurementEvent;
import com.omstu.lavanda.finance.service.AutoTransactionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class FinanceEventListener {

    private final AutoTransactionService autoTransactionService;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = KafkaConfig.TOPIC_ORDER_PAID, groupId = KafkaConfig.GROUP_FINANCE)
    public void handleOrderPaid(@Payload Map<String, Object> eventData,
                                 @Header(KafkaHeaders.RECEIVED_KEY) String key) {
        try {
            log.info("Received ORDER_PAID event: key={}, data={}", key, eventData);
            
            OrderEvent orderEvent = objectMapper.convertValue(eventData, OrderEvent.class);
            orderEvent.setEventType("ORDER_PAID");
            
            autoTransactionService.createIncomeFromOrder(orderEvent);
            autoTransactionService.createTransactionsFromOrderItems(orderEvent);
            
            log.info("Successfully processed ORDER_PAID for order: {}", orderEvent.getOrderId());
        } catch (Exception e) {
            log.error("Error processing ORDER_PAID event: {}", eventData, e);
            throw e;
        }
    }

    @KafkaListener(topics = KafkaConfig.TOPIC_ORDER_CANCELLED, groupId = KafkaConfig.GROUP_FINANCE)
    public void handleOrderCancelled(@Payload Map<String, Object> eventData,
                                      @Header(KafkaHeaders.RECEIVED_KEY) String key) {
        try {
            log.info("Received ORDER_CANCELLED event: key={}, data={}", key, eventData);
            
            OrderEvent orderEvent = objectMapper.convertValue(eventData, OrderEvent.class);
            Long orderId = orderEvent.getOrderId();
            
            if (orderId != null) {
                autoTransactionService.cancelTransactionsForOrder(orderId);
                log.info("Successfully cancelled transactions for order: {}", orderId);
            }
        } catch (Exception e) {
            log.error("Error processing ORDER_CANCELLED event: {}", eventData, e);
            throw e;
        }
    }

    @KafkaListener(topics = KafkaConfig.TOPIC_PROCUREMENT_RECEIVED, groupId = KafkaConfig.GROUP_FINANCE)
    public void handleProcurementReceived(@Payload Map<String, Object> eventData,
                                          @Header(KafkaHeaders.RECEIVED_KEY) String key) {
        try {
            log.info("Received PROCUREMENT_RECEIVED event: key={}, data={}", key, eventData);
            
            ProcurementEvent procurementEvent = objectMapper.convertValue(eventData, ProcurementEvent.class);
            procurementEvent.setEventType("PROCUREMENT_RECEIVED");
            
            autoTransactionService.createExpenseFromProcurement(procurementEvent);
            
            log.info("Successfully processed PROCUREMENT_RECEIVED for procurement: {}", 
                procurementEvent.getProcurementId());
        } catch (Exception e) {
            log.error("Error processing PROCUREMENT_RECEIVED event: {}", eventData, e);
            throw e;
        }
    }

    @KafkaListener(topics = KafkaConfig.TOPIC_INVENTORY_WRITE_OFF, groupId = KafkaConfig.GROUP_FINANCE)
    public void handleInventoryWriteOff(@Payload Map<String, Object> eventData,
                                        @Header(KafkaHeaders.RECEIVED_KEY) String key) {
        try {
            log.info("Received INVENTORY_WRITE_OFF event: key={}, data={}", key, eventData);
            
            InventoryWriteOffEvent writeOffEvent = objectMapper.convertValue(eventData, InventoryWriteOffEvent.class);
            
            autoTransactionService.createExpenseFromInventoryWriteOff(writeOffEvent);
            
            log.info("Successfully processed INVENTORY_WRITE_OFF for write-off: {}", 
                writeOffEvent.getWriteOffId());
        } catch (Exception e) {
            log.error("Error processing INVENTORY_WRITE_OFF event: {}", eventData, e);
            throw e;
        }
    }
}
