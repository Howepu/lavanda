package com.omstu.inventoryservice.mapper;

import com.omstu.inventoryservice.dto.BouquetDto;
import com.omstu.inventoryservice.model.Bouquet;
import com.omstu.inventoryservice.model.BouquetTemplate;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Named;

import java.util.List;

/**
 * @deprecated Продублировано в bouquet-service. Будет удалено.
 */
@Deprecated(since = "1.1.0", forRemoval = true)
@Mapper(componentModel = "spring", uses = {BouquetItemMapper.class})
public interface BouquetMapper {

    @Mapping(source = "template.id", target = "templateId")
    @Mapping(source = "template.name", target = "templateName")
    BouquetDto toDto(Bouquet bouquet);

    @Mapping(source = "templateId", target = "template", qualifiedByName = "templateIdToTemplate")
    Bouquet toEntity(BouquetDto bouquetDto);

    @Mapping(source = "templateId", target = "template", qualifiedByName = "templateIdToTemplate")
    void updateBouquetFromDto(BouquetDto bouquetDto, @MappingTarget Bouquet bouquet);

    List<BouquetDto> toDtoList(List<Bouquet> bouquets);
    
    @Named("templateIdToTemplate")
    default BouquetTemplate templateIdToTemplate(Long id) {
        if (id == null) {
            return null;
        }
        BouquetTemplate template = new BouquetTemplate();
        template.setId(id);
        return template;
    }
}
