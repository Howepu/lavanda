package com.omstu.lavanda.discount.mapper;

import com.omstu.lavanda.discount.dto.CreateDiscountRequest;
import com.omstu.lavanda.discount.dto.DiscountDto;
import com.omstu.lavanda.discount.dto.UpdateDiscountRequest;
import com.omstu.lavanda.discount.model.Discount;
import com.omstu.lavanda.discount.model.DiscountStatus;
import com.omstu.lavanda.discount.model.DiscountTriggerType;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Маппер для преобразования между Entity и DTO для скидок
 */
@Component
public class DiscountMapper {

    /**
     * Преобразовать Discount в DiscountDto
     */
    public DiscountDto toDto(Discount discount) {
        if (discount == null) {
            return null;
        }

        return DiscountDto.builder()
                .id(discount.getId())
                .name(discount.getName())
                .promoCode(discount.getPromoCode())
                .discountType(discount.getDiscountType())
                .discountValue(discount.getDiscountValue())
                .startDate(discount.getStartDate())
                .endDate(discount.getEndDate())
                .categoryId(discount.getCategoryId())
                .categoryName(discount.getCategoryName())
                .usageLimit(discount.getUsageLimit())
                .usageCount(discount.getUsageCount())
                .description(discount.getDescription())
                .status(discount.getStatus())
                .minOrderAmount(discount.getMinOrderAmount())
                .maxDiscountAmount(discount.getMaxDiscountAmount())
                .createdAt(discount.getCreatedAt())
                .updatedAt(discount.getUpdatedAt())
                .createdBy(discount.getCreatedBy())
                .triggerType(discount.getTriggerType())
                .build();
    }

    /**
     * Преобразовать список Discount в список DiscountDto
     */
    public List<DiscountDto> toDtoList(List<Discount> discounts) {
        if (discounts == null) {
            return null;
        }
        return discounts.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Преобразовать CreateDiscountRequest в Discount
     */
    public Discount toEntity(CreateDiscountRequest request) {
        if (request == null) {
            return null;
        }

        // Определяем начальный статус
        DiscountStatus status;
        if (request.isActivateImmediately()) {
            LocalDate today = LocalDate.now();
            if (request.getStartDate().isAfter(today)) {
                status = DiscountStatus.SCHEDULED;
            } else {
                status = DiscountStatus.ACTIVE;
            }
        } else {
            status = DiscountStatus.PAUSED;
        }

        return Discount.builder()
                .name(request.getName())
                .promoCode(request.getPromoCode().toUpperCase())
                .discountType(request.getDiscountType())
                .discountValue(request.getDiscountValue())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .categoryId(request.getCategoryId())
                .categoryName(request.getCategoryName())
                .usageLimit(request.getUsageLimit())
                .usageCount(0)
                .description(request.getDescription())
                .status(status)
                .minOrderAmount(request.getMinOrderAmount())
                .maxDiscountAmount(request.getMaxDiscountAmount())
                .createdBy(request.getCreatedBy())
                .triggerType(request.getTriggerType() != null ? request.getTriggerType() : DiscountTriggerType.MANUAL)
                .build();
    }

    /**
     * Преобразовать DiscountDto в Discount
     */
    public Discount toEntity(DiscountDto dto) {
        if (dto == null) {
            return null;
        }

        return Discount.builder()
                .id(dto.getId())
                .name(dto.getName())
                .promoCode(dto.getPromoCode())
                .discountType(dto.getDiscountType())
                .discountValue(dto.getDiscountValue())
                .startDate(dto.getStartDate())
                .endDate(dto.getEndDate())
                .categoryId(dto.getCategoryId())
                .categoryName(dto.getCategoryName())
                .usageLimit(dto.getUsageLimit())
                .usageCount(dto.getUsageCount())
                .description(dto.getDescription())
                .status(dto.getStatus())
                .minOrderAmount(dto.getMinOrderAmount())
                .maxDiscountAmount(dto.getMaxDiscountAmount())
                .createdBy(dto.getCreatedBy())
                .triggerType(dto.getTriggerType() != null ? dto.getTriggerType() : DiscountTriggerType.MANUAL)
                .build();
    }

    /**
     * Обновить существующую сущность Discount из UpdateDiscountRequest
     */
    public void updateEntity(Discount discount, UpdateDiscountRequest request) {
        if (request == null || discount == null) {
            return;
        }

        if (request.getName() != null) {
            discount.setName(request.getName());
        }
        if (request.getDiscountType() != null) {
            discount.setDiscountType(request.getDiscountType());
        }
        if (request.getDiscountValue() != null) {
            discount.setDiscountValue(request.getDiscountValue());
        }
        if (request.getStartDate() != null) {
            discount.setStartDate(request.getStartDate());
        }
        if (request.getEndDate() != null) {
            discount.setEndDate(request.getEndDate());
        }
        if (request.getCategoryId() != null) {
            discount.setCategoryId(request.getCategoryId());
        }
        if (request.getCategoryName() != null) {
            discount.setCategoryName(request.getCategoryName());
        }
        if (request.getUsageLimit() != null) {
            discount.setUsageLimit(request.getUsageLimit());
        }
        if (request.getDescription() != null) {
            discount.setDescription(request.getDescription());
        }
        if (request.getMinOrderAmount() != null) {
            discount.setMinOrderAmount(request.getMinOrderAmount());
        }
        if (request.getMaxDiscountAmount() != null) {
            discount.setMaxDiscountAmount(request.getMaxDiscountAmount());
        }

        // Обновляем статус на основе новых дат
        discount.updateStatusBasedOnDate();
    }

    /**
     * Обновить существующую сущность Discount из DiscountDto
     */
    public void updateEntity(Discount discount, DiscountDto dto) {
        if (dto == null || discount == null) {
            return;
        }

        if (dto.getName() != null) {
            discount.setName(dto.getName());
        }
        if (dto.getDiscountType() != null) {
            discount.setDiscountType(dto.getDiscountType());
        }
        if (dto.getDiscountValue() != null) {
            discount.setDiscountValue(dto.getDiscountValue());
        }
        if (dto.getStartDate() != null) {
            discount.setStartDate(dto.getStartDate());
        }
        if (dto.getEndDate() != null) {
            discount.setEndDate(dto.getEndDate());
        }
        if (dto.getCategoryId() != null) {
            discount.setCategoryId(dto.getCategoryId());
        }
        if (dto.getCategoryName() != null) {
            discount.setCategoryName(dto.getCategoryName());
        }
        if (dto.getUsageLimit() != null) {
            discount.setUsageLimit(dto.getUsageLimit());
        }
        if (dto.getDescription() != null) {
            discount.setDescription(dto.getDescription());
        }
        if (dto.getMinOrderAmount() != null) {
            discount.setMinOrderAmount(dto.getMinOrderAmount());
        }
        if (dto.getMaxDiscountAmount() != null) {
            discount.setMaxDiscountAmount(dto.getMaxDiscountAmount());
        }
        if (dto.getStatus() != null) {
            discount.setStatus(dto.getStatus());
        }
    }
}
