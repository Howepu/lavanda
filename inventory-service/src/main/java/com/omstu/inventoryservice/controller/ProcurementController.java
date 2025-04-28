package com.omstu.inventoryservice.controller;

import com.omstu.inventoryservice.dto.CreateProcurementOrderRequest;
import com.omstu.inventoryservice.dto.ReceiveProcurementOrderRequest;
import com.omstu.inventoryservice.dto.ProcurementOrderDto;
import com.omstu.inventoryservice.dto.ProcurementRestockPlanDto;
import com.omstu.inventoryservice.dto.SupplierDto;
import com.omstu.inventoryservice.dto.MinStockRecalculationResultDto;
import com.omstu.inventoryservice.service.MinStockRecalculationService;
import com.omstu.inventoryservice.service.ProcurementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/procurement")
@RequiredArgsConstructor
public class ProcurementController {

    private final ProcurementService procurementService;
    private final MinStockRecalculationService minStockRecalculationService;

    @GetMapping("/suppliers")
    public ResponseEntity<List<SupplierDto>> getSuppliers() {
        return ResponseEntity.ok(procurementService.getSuppliers());
    }

    @GetMapping("/suppliers/{id}")
    public ResponseEntity<SupplierDto> getSupplierById(@PathVariable Long id) {
        return ResponseEntity.ok(procurementService.getSupplierById(id));
    }

    @PostMapping("/suppliers")
    public ResponseEntity<SupplierDto> createSupplier(@Valid @RequestBody SupplierDto supplierDto) {
        return new ResponseEntity<>(procurementService.createSupplier(supplierDto), HttpStatus.CREATED);
    }

    @PutMapping("/suppliers/{id}")
    public ResponseEntity<SupplierDto> updateSupplier(@PathVariable Long id, @Valid @RequestBody SupplierDto supplierDto) {
        return ResponseEntity.ok(procurementService.updateSupplier(id, supplierDto));
    }

    @DeleteMapping("/suppliers/{id}")
    public ResponseEntity<Void> deactivateSupplier(@PathVariable Long id) {
        procurementService.deactivateSupplier(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/restock-plan")
    public ResponseEntity<ProcurementRestockPlanDto> getRestockPlan() {
        return ResponseEntity.ok(procurementService.getRestockPlan());
    }

    @PostMapping("/min-stock/recalculate")
    public ResponseEntity<MinStockRecalculationResultDto> recalculateMinStock() {
        return ResponseEntity.ok(minStockRecalculationService.recalculate(java.time.LocalDate.now()));
    }

    @GetMapping("/orders")
    public ResponseEntity<List<ProcurementOrderDto>> getOrders() {
        return ResponseEntity.ok(procurementService.getOrders());
    }

    @PostMapping("/orders/from-restock-plan")
    public ResponseEntity<ProcurementOrderDto> createFromRestockPlan(@Valid @RequestBody CreateProcurementOrderRequest request) {
        return new ResponseEntity<>(procurementService.createFromRestockPlan(request), HttpStatus.CREATED);
    }

    @PostMapping("/orders/{id}/receive")
    public ResponseEntity<ProcurementOrderDto> receiveOrder(@PathVariable Long id) {
        return ResponseEntity.ok(procurementService.receiveOrder(id));
    }

    @PostMapping("/orders/{id}/receive-actual")
    public ResponseEntity<ProcurementOrderDto> receiveOrderWithActualQuantities(
            @PathVariable Long id,
            @Valid @RequestBody ReceiveProcurementOrderRequest request) {
        return ResponseEntity.ok(procurementService.receiveOrderWithActualQuantities(id, request));
    }

    @PostMapping("/orders/{id}/cancel")
    public ResponseEntity<ProcurementOrderDto> cancelOrder(@PathVariable Long id) {
        return ResponseEntity.ok(procurementService.cancelOrder(id));
    }
}