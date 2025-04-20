package com.omstu.lavanda.employee.service;

import com.omstu.lavanda.employee.dto.ApproveVacationRequest;
import com.omstu.lavanda.employee.dto.CreateVacationRequest;
import com.omstu.lavanda.employee.dto.RejectVacationRequest;
import com.omstu.lavanda.employee.dto.VacationBalanceDto;
import com.omstu.lavanda.employee.dto.VacationDto;
import com.omstu.lavanda.employee.model.VacationStatus;

import java.util.List;

public interface VacationService {

    VacationDto createVacation(CreateVacationRequest request);

    VacationDto getVacationById(Long id);

    List<VacationDto> getVacationsByEmployee(Long employeeId);

    List<VacationDto> getVacationsByEmployeeAndStatus(Long employeeId, VacationStatus status);

    List<VacationDto> getVacationsByStatus(VacationStatus status);

    List<VacationDto> getPendingVacations();

    VacationDto approveVacation(Long id, ApproveVacationRequest request);

    VacationDto rejectVacation(Long id, RejectVacationRequest request);

    VacationDto cancelVacation(Long id);

    VacationBalanceDto getVacationBalance(Long employeeId, int year);

    void deleteVacation(Long id);

    List<VacationDto> getActiveVacationsOnDate(java.time.LocalDate date);

    boolean hasOverlappingVacations(Long employeeId, java.time.LocalDate startDate, java.time.LocalDate endDate);
}
