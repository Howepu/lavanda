package com.omstu.lavanda.employee.mapper;

import com.omstu.lavanda.employee.dto.CreateEmployeeRequest;
import com.omstu.lavanda.employee.dto.EmployeeDto;
import com.omstu.lavanda.employee.dto.EmployeeSummaryDto;
import com.omstu.lavanda.employee.dto.UpdateEmployeeRequest;
import com.omstu.lavanda.employee.model.Employee;
import org.mapstruct.*;

import java.util.List;

/**
 * MapStruct маппер для преобразования между Employee и DTO
 */
@Mapper(componentModel = "spring", nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface EmployeeMapper {

    /**
     * Преобразование Entity в DTO
     */
    @Mapping(target = "departmentDisplayName", expression = "java(employee.getDepartment().getDisplayName())")
    @Mapping(target = "statusDisplayName", expression = "java(employee.getStatus().getDisplayName())")
    EmployeeDto toDto(Employee employee);

    /**
     * Преобразование списка Entity в список DTO
     */
    List<EmployeeDto> toDtoList(List<Employee> employees);

    /**
     * Преобразование CreateEmployeeRequest в Entity
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "terminationDate", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    Employee toEntity(CreateEmployeeRequest request);

    /**
     * Обновление Entity из UpdateEmployeeRequest
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(@MappingTarget Employee employee, UpdateEmployeeRequest request);

    /**
     * Преобразование Entity в краткое DTO
     */
    @Mapping(target = "departmentDisplayName", expression = "java(employee.getDepartment().getDisplayName())")
    EmployeeSummaryDto toSummaryDto(Employee employee);

    /**
     * Преобразование списка Entity в список кратких DTO
     */
    List<EmployeeSummaryDto> toSummaryDtoList(List<Employee> employees);
}
