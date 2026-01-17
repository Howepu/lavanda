package com.omstu.inventoryservice.mapper;

import com.omstu.inventoryservice.dto.FloristicProductDto;
import com.omstu.inventoryservice.model.Category;
import com.omstu.inventoryservice.model.FloristicProduct;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Named;

import java.util.List;

@Mapper(componentModel = "spring", uses = {CategoryMapper.class})
public interface FloristicProductMapper {

    @Mapping(source = "category.id", target = "categoryId")
    @Mapping(source = "category.name", target = "categoryName")
    FloristicProductDto toDto(FloristicProduct floristicProduct);

    @Mapping(source = "categoryId", target = "category", qualifiedByName = "categoryIdToCategory")
    FloristicProduct toEntity(FloristicProductDto floristicProductDto);

    @Mapping(source = "categoryId", target = "category", qualifiedByName = "categoryIdToCategory")
    void updateFloristicProductFromDto(FloristicProductDto floristicProductDto, @MappingTarget FloristicProduct floristicProduct);

    List<FloristicProductDto> toDtoList(List<FloristicProduct> floristicProducts);
    
    @Named("categoryIdToCategory")
    default Category categoryIdToCategory(Long id) {
        if (id == null) {
            return null;
        }
        Category category = new Category();
        category.setId(id);
        return category;
    }
}
