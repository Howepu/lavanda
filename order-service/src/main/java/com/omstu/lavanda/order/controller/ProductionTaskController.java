package com.omstu.lavanda.order.controller;

import com.omstu.lavanda.order.dto.ProductionTaskDto;
import com.omstu.lavanda.order.service.ProductionTaskService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/production-tasks")
@RequiredArgsConstructor
public class ProductionTaskController {

    private final ProductionTaskService productionTaskService;

    @GetMapping
    public ResponseEntity<List<ProductionTaskDto>> getActiveTasks() {
        return ResponseEntity.ok(productionTaskService.getActiveTasks());
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<ProductionTaskDto> getTaskByOrderId(@PathVariable Long orderId) {
        ProductionTaskDto task = productionTaskService.getTaskByOrderId(orderId);
        if (task == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(task);
    }
}