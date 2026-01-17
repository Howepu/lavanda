package com.omstu.inventoryservice.mapper;

import com.omstu.inventoryservice.dto.CategoryDto;
import com.omstu.inventoryservice.model.Category;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;

import java.util.List;

@Mapper(componentModel = "spring")
public interface CategoryMapper {

    CategoryDto toDto(Category category);

    Category toEntity(CategoryDto categoryDto);

    void updateCategoryFromDto(CategoryDto categoryDto, @MappingTarget Category category);

    List<CategoryDto> toDtoList(List<Category> categories);
}
