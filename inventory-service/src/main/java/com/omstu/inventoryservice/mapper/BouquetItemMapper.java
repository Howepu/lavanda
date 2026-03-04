package com.omstu.inventoryservice.mapper;

import com.omstu.inventoryservice.dto.BouquetItemDto;
import com.omstu.inventoryservice.model.Bouquet;
import com.omstu.inventoryservice.model.BouquetItem;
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
public interface BouquetItemMapper {

    @Mapping(source = "bouquet.id", target = "bouquetId")
    @Mapping(source = "product.id", target = "productId")
    @Mapping(source = "product.name", target = "productName")
    BouquetItemDto toDto(BouquetItem bouquetItem);

    @Mapping(source = "bouquetId", target = "bouquet", qualifiedByName = "bouquetIdToBouquet")
    @Mapping(source = "productId", target = "product", qualifiedByName = "productIdToProduct")
    BouquetItem toEntity(BouquetItemDto bouquetItemDto);

    @Mapping(source = "bouquetId", target = "bouquet", qualifiedByName = "bouquetIdToBouquet")
    @Mapping(source = "productId", target = "product", qualifiedByName = "productIdToProduct")
    void updateBouquetItemFromDto(BouquetItemDto bouquetItemDto, @MappingTarget BouquetItem bouquetItem);

    List<BouquetItemDto> toDtoList(List<BouquetItem> bouquetItems);
    
    @Named("bouquetIdToBouquet")
    default Bouquet bouquetIdToBouquet(Long id) {
        if (id == null) {
            return null;
        }
        Bouquet bouquet = new Bouquet();
        bouquet.setId(id);
        return bouquet;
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
