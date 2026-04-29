package com.omstu.lavanda.order.service;

import com.omstu.lavanda.order.dto.OrderDto;
import com.omstu.lavanda.order.dto.ProductionTaskDto;
import com.omstu.lavanda.order.mapper.OrderMapper;
import com.omstu.lavanda.order.model.Order;
import com.omstu.lavanda.order.model.ProductionTask;
import com.omstu.lavanda.order.model.ProductionTaskStatus;
import com.omstu.lavanda.order.repository.ProductionTaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductionTaskService {

    private final ProductionTaskRepository productionTaskRepository;
    private final OrderMapper orderMapper;

    @Transactional
    public ProductionTaskDto upsertFromOrder(Order order) {
        if (order == null) {
            return null;
        }

        ProductionTask task = productionTaskRepository.findByOrder_Id(order.getId())
                .orElseGet(ProductionTask::new);
        task.syncFromOrder(order);

        ProductionTask saved = productionTaskRepository.save(task);
        return toDto(saved);
    }

    public List<ProductionTaskDto> getActiveTasks() {
        return productionTaskRepository.findByTaskStatusInOrderByDeliveryDateAsc(
                        List.of(ProductionTaskStatus.PENDING, ProductionTaskStatus.ASSIGNED, ProductionTaskStatus.IN_PROGRESS))
                .stream()
                .map(this::toDto)
                .toList();
    }

    public ProductionTaskDto getTaskByOrderId(Long orderId) {
        return productionTaskRepository.findByOrder_Id(orderId)
                .map(this::toDto)
                .orElse(null);
    }

    private ProductionTaskDto toDto(ProductionTask task) {
        if (task == null) {
            return null;
        }

        Order order = task.getOrder();
        OrderDto orderDto = orderMapper.toDto(order);

        return ProductionTaskDto.builder()
                .id(task.getId())
                .orderId(orderDto.getId())
                .orderNumber(orderDto.getOrderNumber())
                .orderStatus(task.getOrderStatus())
                .taskStatus(task.getTaskStatus())
                .customerName(orderDto.getCustomerName())
                .customerPhone(orderDto.getCustomerPhone())
                .deliveryDate(orderDto.getDeliveryDate())
                .totalAmount(orderDto.getTotalAmount())
                .finalAmount(orderDto.getFinalAmount())
                .notes(orderDto.getNotes())
                .taskDescription(task.getTaskDescription())
                .assignedFloristId(orderDto.getAssignedFloristId())
                .items(orderDto.getItems())
                .reservedAt(task.getReservedAt())
                .startedAt(task.getStartedAt())
                .completedAt(task.getCompletedAt())
                .createdAt(task.getCreatedAt())
                .updatedAt(task.getUpdatedAt())
                .build();
    }
}