package com.omstu.bouquetservice.mapper;

import com.omstu.bouquetservice.dto.*;
import com.omstu.bouquetservice.model.*;
import org.mapstruct.*;

import java.util.List;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface BouquetMapper {

    // Category mappings
    @Mapping(target = "templatesCount", expression = "java(category.getTemplates() != null ? category.getTemplates().size() : 0)")
    BouquetCategoryDto toCategoryDto(BouquetCategory category);

    List<BouquetCategoryDto> toCategoryDtoList(List<BouquetCategory> categories);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "isActive", constant = "true")
    @Mapping(target = "templates", ignore = true)
    BouquetCategory toCategory(CreateBouquetCategoryRequest request);

    // Template mappings
    @Mapping(target = "categoryId", source = "category.id")
    @Mapping(target = "categoryName", source = "category.name")
    @Mapping(target = "recommendedPrice", expression = "java(template.calculateRecommendedPrice())")
    BouquetTemplateDto toTemplateDto(BouquetTemplate template);

    List<BouquetTemplateDto> toTemplateDtoList(List<BouquetTemplate> templates);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "category", ignore = true)
    @Mapping(target = "costPrice", ignore = true)
    @Mapping(target = "rating", constant = "0.0")
    @Mapping(target = "salesCount", constant = "0")
    @Mapping(target = "isActive", constant = "true")
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "ingredients", ignore = true)
    BouquetTemplate toTemplate(CreateBouquetTemplateRequest request);

    // Ingredient mappings
    BouquetIngredientDto toIngredientDto(BouquetIngredient ingredient);

    List<BouquetIngredientDto> toIngredientDtoList(List<BouquetIngredient> ingredients);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "bouquetTemplate", ignore = true)
    @Mapping(target = "totalPrice", ignore = true)
    BouquetIngredient toIngredient(CreateBouquetIngredientRequest request);

    // Bouquet mappings
    @Mapping(target = "templateId", source = "template.id")
    @Mapping(target = "templateName", source = "template.name")
    BouquetDto toBouquetDto(Bouquet bouquet);

    List<BouquetDto> toBouquetDtoList(List<Bouquet> bouquets);

    // Item mappings
    BouquetItemDto toItemDto(BouquetItem item);

    List<BouquetItemDto> toItemDtoList(List<BouquetItem> items);
}

