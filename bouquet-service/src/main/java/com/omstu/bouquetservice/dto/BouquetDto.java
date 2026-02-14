package com.omstu.bouquetservice.dto;

import com.omstu.bouquetservice.model.BouquetStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BouquetDto {
    private Long id;
    private String name;
    private String description;
    private Long templateId;
    private String templateName;
    private Boolean isCustom;
    private BigDecimal totalPrice;
    private BigDecimal costPrice;
    private Long orderId;
    private Long floristId;
    private BouquetStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime assembledAt;
    private List<BouquetItemDto> items;
}

