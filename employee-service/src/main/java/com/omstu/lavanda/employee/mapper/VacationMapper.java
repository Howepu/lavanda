package com.omstu.lavanda.employee.mapper;

import com.omstu.lavanda.employee.dto.CreateVacationRequest;
import com.omstu.lavanda.employee.dto.VacationDto;
import com.omstu.lavanda.employee.model.Vacation;
import org.mapstruct.*;

import java.util.List;

@Mapper(componentModel = "spring", nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface VacationMapper {

    @Mapping(target = "employeeId", source = "employee.id")
    @Mapping(target = "employeeName", source = "employee.fullName")
    @Mapping(target = "vacationTypeDisplayName", expression = "java(vacation.getVacationType().getDisplayName())")
    @Mapping(target = "statusDisplayName", expression = "java(vacation.getStatus().getDisplayName())")
    @Mapping(target = "approvedByName", ignore = true)
    VacationDto toDto(Vacation vacation);

    List<VacationDto> toDtoList(List<Vacation> vacations);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "employee", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "approvedBy", ignore = true)
    @Mapping(target = "approvedAt", ignore = true)
    @Mapping(target = "rejectionReason", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    Vacation toEntity(CreateVacationRequest request);
}
