package com.omstu.inventoryservice.mapper;

import com.omstu.inventoryservice.dto.BouquetTemplateDto;
import com.omstu.inventoryservice.model.BouquetTemplate;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import java.util.List;

/**
 * @deprecated Продублировано в bouquet-service. Будет удалено.
 */
@Deprecated(since = "1.1.0", forRemoval = true)
@Mapper(componentModel = "spring", uses = {BouquetTemplateItemMapper.class})
public interface BouquetTemplateMapper {

    BouquetTemplateDto toDto(BouquetTemplate bouquetTemplate);

    BouquetTemplate toEntity(BouquetTemplateDto bouquetTemplateDto);

    void updateBouquetTemplateFromDto(BouquetTemplateDto bouquetTemplateDto, @MappingTarget BouquetTemplate bouquetTemplate);

    List<BouquetTemplateDto> toDtoList(List<BouquetTemplate> bouquetTemplates);
}
