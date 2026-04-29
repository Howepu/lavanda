package com.omstu.inventoryservice.mapper;

import com.omstu.inventoryservice.dto.FreshnessCalendarDto;
import com.omstu.inventoryservice.model.FreshnessCalendar;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

@Component
public class FreshnessCalendarMapper {

    public FreshnessCalendarDto toDto(FreshnessCalendar entity) {
        if (entity == null) return null;

        FreshnessCalendarDto dto = new FreshnessCalendarDto();
        dto.setId(entity.getId());
        dto.setFlowerId(entity.getFlowerId());
        
        if (entity.getFlower() != null) {
            dto.setFlowerName(entity.getFlower().getName());
        }
        
        dto.setBatchNumber(entity.getBatchNumber());
        dto.setQuantity(entity.getQuantity());
        dto.setReceivedQuantity(entity.getReceivedQuantity());
        dto.setConsumedQuantity(entity.getConsumedQuantity());
        dto.setWrittenOffQuantity(entity.getWrittenOffQuantity());
        dto.setReservedQuantity(entity.getReservedQuantity());
        dto.setDeliveryDate(entity.getDeliveryDate());
        dto.setExpiryDate(entity.getExpiryDate());
        dto.setFreshnessStatus(entity.getFreshnessStatus());
        dto.setLifecycleStatus(entity.getLifecycleStatus());
        dto.setStorageConditions(entity.getStorageConditions());
        dto.setTemperatureCelsius(entity.getTemperatureCelsius());
        dto.setHumidityPercentage(entity.getHumidityPercentage());
        dto.setDiscountPercentage(entity.getDiscountPercentage());
        dto.setIsSold(entity.getIsSold());
        dto.setSoldDate(entity.getSoldDate());
        dto.setClosedAt(entity.getClosedAt());
        dto.setClosureReason(entity.getClosureReason());
        dto.setNotes(entity.getNotes());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());

        // Вычисляемые поля
        dto.setFreshnessPercentage(entity.calculateFreshnessPercentage());
        dto.setAvailableQuantity(entity.getAvailableQuantity());
        dto.setDaysRemaining(entity.getDaysRemaining());
        dto.setDaysFromDelivery(entity.getDaysFromDelivery());
        dto.setRecommendedDiscount(entity.calculateRecommendedDiscount());

        return dto;
    }

    public FreshnessCalendar toEntity(FreshnessCalendarDto dto) {
        if (dto == null) return null;

        FreshnessCalendar entity = new FreshnessCalendar();
        entity.setId(dto.getId());
        entity.setFlowerId(dto.getFlowerId());
        entity.setBatchNumber(dto.getBatchNumber());
        entity.setQuantity(dto.getQuantity());
        entity.setReceivedQuantity(dto.getReceivedQuantity());
        entity.setConsumedQuantity(dto.getConsumedQuantity());
        entity.setWrittenOffQuantity(dto.getWrittenOffQuantity());
        entity.setReservedQuantity(0);
        entity.setDeliveryDate(dto.getDeliveryDate());
        entity.setExpiryDate(dto.getExpiryDate());
        entity.setFreshnessStatus(dto.getFreshnessStatus());
        entity.setLifecycleStatus(dto.getLifecycleStatus());
        entity.setStorageConditions(dto.getStorageConditions());
        entity.setTemperatureCelsius(dto.getTemperatureCelsius());
        entity.setHumidityPercentage(dto.getHumidityPercentage());
        entity.setDiscountPercentage(dto.getDiscountPercentage() != null ? dto.getDiscountPercentage() : 0);
        entity.setIsSold(dto.getIsSold() != null ? dto.getIsSold() : false);
        entity.setSoldDate(dto.getSoldDate());
        entity.setClosedAt(dto.getClosedAt());
        entity.setClosureReason(dto.getClosureReason());
        entity.setNotes(dto.getNotes());

        return entity;
    }

    public List<FreshnessCalendarDto> toDtoList(List<FreshnessCalendar> entities) {
        if (entities == null) return null;
        return entities.stream().map(this::toDto).collect(Collectors.toList());
    }

    public List<FreshnessCalendar> toEntityList(List<FreshnessCalendarDto> dtos) {
        if (dtos == null) return null;
        return dtos.stream().map(this::toEntity).collect(Collectors.toList());
    }
}
