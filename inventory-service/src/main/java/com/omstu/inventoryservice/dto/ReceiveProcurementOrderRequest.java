package com.omstu.inventoryservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReceiveProcurementOrderRequest {

    @Valid
    @NotNull(message = "Необходимо передать позиции приёмки")
    private List<ReceiveItemDto> items;

    @Size(max = 1000)
    private String notes;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReceiveItemDto {

        @NotNull(message = "ID позиции обязателен")
        private Long itemId;

        @NotNull(message = "Фактическое количество обязательно")
        private Integer quantityReceived;

        private String batchNumber;

        private String notes;
    }
}
