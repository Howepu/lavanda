package com.omstu.inventoryservice.mapper;

import com.omstu.inventoryservice.dto.ProductDto;
import com.omstu.inventoryservice.model.Category;
import com.omstu.inventoryservice.model.Product;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Named;

import java.util.List;

@Mapper(componentModel = "spring", uses = {CategoryMapper.class})
public interface ProductMapper {

    @Mapping(source = "category.id", target = "categoryId")
    @Mapping(source = "category.name", target = "categoryName")
    ProductDto toDto(Product product);

    @Mapping(source = "categoryId", target = "category", qualifiedByName = "categoryIdToCategory")
    Product toEntity(ProductDto productDto);

    @Mapping(source = "categoryId", target = "category", qualifiedByName = "categoryIdToCategory")
    void updateProductFromDto(ProductDto productDto, @MappingTarget Product product);

    List<ProductDto> toDtoList(List<Product> products);
    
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
