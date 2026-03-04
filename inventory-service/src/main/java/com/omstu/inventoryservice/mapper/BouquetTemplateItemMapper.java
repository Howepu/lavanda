package com.omstu.inventoryservice.mapper;

import com.omstu.inventoryservice.dto.BouquetTemplateItemDto;
import com.omstu.inventoryservice.model.BouquetTemplate;
import com.omstu.inventoryservice.model.BouquetTemplateItem;
import com.omstu.inventoryservice.model.Product;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Named;

import java.util.List;

/**
 * @deprecated Продублировано в bouquet-service. Будет удалено.
 */
@Deprecated(since = "1.1.0", forRemoval = true)
@Mapper(componentModel = "spring", uses = {ProductMapper.class})
public interface BouquetTemplateItemMapper {

    @Mapping(source = "bouquetTemplate.id", target = "bouquetTemplateId")
    @Mapping(source = "product.id", target = "productId")
    @Mapping(source = "product.name", target = "productName")
    BouquetTemplateItemDto toDto(BouquetTemplateItem bouquetTemplateItem);

    @Mapping(source = "bouquetTemplateId", target = "bouquetTemplate", qualifiedByName = "bouquetTemplateIdToTemplate")
    @Mapping(source = "productId", target = "product", qualifiedByName = "productIdToProduct")
    BouquetTemplateItem toEntity(BouquetTemplateItemDto bouquetTemplateItemDto);

    @Mapping(source = "bouquetTemplateId", target = "bouquetTemplate", qualifiedByName = "bouquetTemplateIdToTemplate")
    @Mapping(source = "productId", target = "product", qualifiedByName = "productIdToProduct")
    void updateBouquetTemplateItemFromDto(BouquetTemplateItemDto bouquetTemplateItemDto, @MappingTarget BouquetTemplateItem bouquetTemplateItem);

    List<BouquetTemplateItemDto> toDtoList(List<BouquetTemplateItem> bouquetTemplateItems);
    
    @Named("bouquetTemplateIdToTemplate")
    default BouquetTemplate bouquetTemplateIdToTemplate(Long id) {
        if (id == null) {
            return null;
        }
        BouquetTemplate bouquetTemplate = new BouquetTemplate();
        bouquetTemplate.setId(id);
        return bouquetTemplate;
    }
    
    @Named("productIdToProduct")
    default Product productIdToProduct(Long id) {
        if (id == null) {
            return null;
        }
        Product product = new Product();
        product.setId(id);
        return product;
    }
}
