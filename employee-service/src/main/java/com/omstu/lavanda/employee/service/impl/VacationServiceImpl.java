package com.omstu.lavanda.employee.service.impl;

import com.omstu.lavanda.employee.dto.ApproveVacationRequest;
import com.omstu.lavanda.employee.dto.CreateVacationRequest;
import com.omstu.lavanda.employee.dto.RejectVacationRequest;
import com.omstu.lavanda.employee.dto.VacationBalanceDto;
import com.omstu.lavanda.employee.dto.VacationDto;
import com.omstu.lavanda.employee.mapper.VacationMapper;
import com.omstu.lavanda.employee.model.Employee;
import com.omstu.lavanda.employee.model.Vacation;
import com.omstu.lavanda.employee.model.VacationStatus;
import com.omstu.lavanda.employee.model.VacationType;
import com.omstu.lavanda.employee.repository.EmployeeRepository;
import com.omstu.lavanda.employee.repository.VacationRepository;
import com.omstu.lavanda.employee.service.VacationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class VacationServiceImpl implements VacationService {

    private final VacationRepository vacationRepository;
    private final EmployeeRepository employeeRepository;
    private final VacationMapper vacationMapper;

    private static final int DEFAULT_VACATION_DAYS = 28;

    @Override
    public VacationDto createVacation(CreateVacationRequest request) {
        log.info("Создание заявки на отпуск для сотрудника {}", request.getEmployeeId());

        Employee employee = employeeRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new RuntimeException("Сотрудник не найден"));

        // Проверяем, что дата окончания после даты начала
        if (request.getEndDate().isBefore(request.getStartDate())) {
            throw new RuntimeException("Дата окончания не может быть раньше даты начала");
        }

        // Проверяем на пересечение с другими отпусками
        List<Vacation> overlapping = vacationRepository.findOverlappingVacations(
                request.getEmployeeId(), request.getStartDate(), request.getEndDate());
        if (!overlapping.isEmpty()) {
            throw new RuntimeException("Период отпуска пересекается с уже существующим отпуском");
        }

        // Рассчитываем количество дней
        int totalDays = (int) ChronoUnit.DAYS.between(request.getStartDate(), request.getEndDate()) + 1;

        Vacation vacation = vacationMapper.toEntity(request);
        vacation.setEmployee(employee);
        vacation.setTotalDays(totalDays);
        vacation.setStatus(VacationStatus.PENDING);

        Vacation savedVacation = vacationRepository.save(vacation);
        log.info("Заявка на отпуск создана с ID: {}", savedVacation.getId());

        return vacationMapper.toDto(savedVacation);
    }

    @Override
    @Transactional(readOnly = true)
    public VacationDto getVacationById(Long id) {
        Vacation vacation = vacationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Отпуск не найден"));
        VacationDto dto = vacationMapper.toDto(vacation);
        // Устанавливаем имя утверждающего если есть
        if (vacation.getApprovedBy() != null) {
            employeeRepository.findById(vacation.getApprovedBy())
                    .ifPresent(approver -> dto.setApprovedByName(approver.getFullName()));
        }
        return dto;
    }

    @Override
    @Transactional(readOnly = true)
    public List<VacationDto> getVacationsByEmployee(Long employeeId) {
        return vacationMapper.toDtoList(vacationRepository.findByEmployeeId(employeeId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<VacationDto> getVacationsByEmployeeAndStatus(Long employeeId, VacationStatus status) {
        return vacationMapper.toDtoList(vacationRepository.findByEmployeeIdAndStatus(employeeId, status));
    }

    @Override
    @Transactional(readOnly = true)
    public List<VacationDto> getVacationsByStatus(VacationStatus status) {
        return vacationMapper.toDtoList(vacationRepository.findByStatus(status));
    }

    @Override
    @Transactional(readOnly = true)
    public List<VacationDto> getPendingVacations() {
        return vacationMapper.toDtoList(vacationRepository.findPendingVacationsOrderByCreatedAt());
    }

    @Override
    public VacationDto approveVacation(Long id, ApproveVacationRequest request) {
        log.info("Утверждение отпуска {} менеджером {}", id, request.getApprovedBy());

        Vacation vacation = vacationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Отпуск не найден"));

        if (vacation.getStatus() != VacationStatus.PENDING) {
            throw new RuntimeException("Можно утвердить только заявку в статусе 'На согласовании'");
        }

        vacation.setStatus(VacationStatus.APPROVED);
        vacation.setApprovedBy(request.getApprovedBy());
        vacation.setApprovedAt(java.time.LocalDateTime.now());

        // Обновляем статус сотрудника на "В отпуске"
        Employee employee = vacation.getEmployee();
        employee.setStatus(com.omstu.lavanda.employee.model.EmployeeStatus.ON_VACATION);
        employeeRepository.save(employee);

        Vacation updatedVacation = vacationRepository.save(vacation);
        log.info("Отпуск {} утверждён", id);

        return getVacationById(updatedVacation.getId());
    }

    @Override
    public VacationDto rejectVacation(Long id, RejectVacationRequest request) {
        log.info("Отклонение отпуска {} менеджером {}", id, request.getRejectedBy());

        Vacation vacation = vacationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Отпуск не найден"));

        if (vacation.getStatus() != VacationStatus.PENDING) {
            throw new RuntimeException("Можно отклонить только заявку в статусе 'На согласовании'");
        }

        vacation.setStatus(VacationStatus.REJECTED);
        vacation.setRejectionReason(request.getReason());

        Vacation updatedVacation = vacationRepository.save(vacation);
        log.info("Отпуск {} отклонён", id);

        return vacationMapper.toDto(updatedVacation);
    }

    @Override
    public VacationDto cancelVacation(Long id) {
        log.info("Отмена отпуска {}", id);

        Vacation vacation = vacationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Отпуск не найден"));

        if (vacation.getStatus() != VacationStatus.PENDING && vacation.getStatus() != VacationStatus.APPROVED) {
            throw new RuntimeException("Нельзя отменить отпуск в текущем статусе");
        }

        vacation.setStatus(VacationStatus.CANCELLED);

        // Возвращаем сотрудника в статус ACTIVE если он был в отпуске
        if (vacation.getStatus() == VacationStatus.APPROVED) {
            Employee employee = vacation.getEmployee();
            employee.setStatus(com.omstu.lavanda.employee.model.EmployeeStatus.ACTIVE);
            employeeRepository.save(employee);
        }

        Vacation updatedVacation = vacationRepository.save(vacation);
        log.info("Отпуск {} отменён", id);

        return vacationMapper.toDto(updatedVacation);
    }

    @Override
    @Transactional(readOnly = true)
    public VacationBalanceDto getVacationBalance(Long employeeId, int year) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Сотрудник не найден"));

        Integer usedVacationDays = vacationRepository.sumVacationDaysByEmployeeAndYear(
                employeeId, VacationType.PAID, year);
        Integer usedSickDays = vacationRepository.sumVacationDaysByEmployeeAndYear(
                employeeId, VacationType.SICK, year);
        Integer usedUnpaidDays = vacationRepository.sumVacationDaysByEmployeeAndYear(
                employeeId, VacationType.UNPAID, year);

        int used = usedVacationDays != null ? usedVacationDays : 0;
        int remaining = DEFAULT_VACATION_DAYS - used;

        return VacationBalanceDto.builder()
                .employeeId(employeeId)
                .employeeName(employee.getFullName())
                .year(year)
                .totalVacationDays(DEFAULT_VACATION_DAYS)
                .usedVacationDays(used)
                .remainingVacationDays(Math.max(remaining, 0))
                .usedSickDays(usedSickDays != null ? usedSickDays : 0)
                .usedUnpaidDays(usedUnpaidDays != null ? usedUnpaidDays : 0)
                .build();
    }

    @Override
    public void deleteVacation(Long id) {
        log.info("Удаление отпуска {}", id);

        if (!vacationRepository.existsById(id)) {
            throw new RuntimeException("Отпуск не найден");
        }

        vacationRepository.deleteById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VacationDto> getActiveVacationsOnDate(LocalDate date) {
        return vacationMapper.toDtoList(vacationRepository.findActiveVacationsOnDate(date));
    }

    @Override
    @Transactional(readOnly = true)
    public boolean hasOverlappingVacations(Long employeeId, LocalDate startDate, LocalDate endDate) {
        List<Vacation> overlapping = vacationRepository.findOverlappingVacations(employeeId, startDate, endDate);
        return !overlapping.isEmpty();
    }
}
