package com.omstu.lavanda.employee.service.impl;

import com.omstu.lavanda.employee.dto.ClockInRequest;
import com.omstu.lavanda.employee.dto.ClockOutRequest;
import com.omstu.lavanda.employee.dto.TimeEntryDto;
import com.omstu.lavanda.employee.dto.TimeReportDto;
import com.omstu.lavanda.employee.mapper.TimeEntryMapper;
import com.omstu.lavanda.employee.model.Employee;
import com.omstu.lavanda.employee.model.TimeEntry;
import com.omstu.lavanda.employee.model.WorkSchedule;
import com.omstu.lavanda.employee.repository.EmployeeRepository;
import com.omstu.lavanda.employee.repository.TimeEntryRepository;
import com.omstu.lavanda.employee.repository.WorkScheduleRepository;
import com.omstu.lavanda.employee.service.TimeEntryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class TimeEntryServiceImpl implements TimeEntryService {

    private final TimeEntryRepository timeEntryRepository;
    private final EmployeeRepository employeeRepository;
    private final WorkScheduleRepository workScheduleRepository;
    private final TimeEntryMapper timeEntryMapper;

    private static final int STANDARD_WORK_HOURS = 8;
    private static final LocalTime LATE_THRESHOLD = LocalTime.of(8, 15);

    @Override
    public TimeEntryDto clockIn(ClockInRequest request) {
        log.info("Отметка прихода сотрудника {} на {}", request.getEmployeeId(), request.getWorkDate());

        Employee employee = employeeRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new RuntimeException("Сотрудник не найден"));

        Optional<TimeEntry> existingEntry = timeEntryRepository.findByEmployeeIdAndWorkDate(request.getEmployeeId(), request.getWorkDate());
        if (existingEntry.isPresent()) {
            throw new RuntimeException("На эту дату уже есть отметка о приходе");
        }

        TimeEntry entry = timeEntryMapper.toEntity(request);
        entry.setEmployee(employee);

        // Проверяем опоздание
        WorkSchedule schedule = workScheduleRepository.findByEmployeeIdAndWorkDateBetween(
                request.getEmployeeId(), request.getWorkDate(), request.getWorkDate())
                .stream().findFirst().orElse(null);

        if (schedule != null) {
            LocalTime scheduledStart = schedule.getStartTime();
            if (request.getClockIn().isAfter(scheduledStart.plusMinutes(15))) {
                entry.setIsLate(true);
                entry.setLateMinutes((int) Duration.between(scheduledStart, request.getClockIn()).toMinutes());
            }
        } else if (request.getClockIn().isAfter(LATE_THRESHOLD)) {
            entry.setIsLate(true);
            entry.setLateMinutes((int) Duration.between(LATE_THRESHOLD, request.getClockIn()).toMinutes());
        }

        TimeEntry savedEntry = timeEntryRepository.save(entry);
        log.info("Отметка прихода создана: {}", savedEntry.getId());

        return timeEntryMapper.toDto(savedEntry);
    }

    @Override
    public TimeEntryDto clockOut(Long entryId, ClockOutRequest request) {
        log.info("Отметка ухода для записи {}", entryId);

        TimeEntry entry = timeEntryRepository.findById(entryId)
                .orElseThrow(() -> new RuntimeException("Запись не найдена"));

        if (entry.getClockOut() != null) {
            throw new RuntimeException("Уход уже отмечен");
        }

        if (request.getClockOut().isBefore(entry.getClockIn())) {
            throw new RuntimeException("Время ухода не может быть раньше времени прихода");
        }

        entry.setClockOut(request.getClockOut());

        // Рассчитываем отработанные часы
        Duration workDuration = Duration.between(entry.getClockIn(), request.getClockOut());
        double hoursWorked = workDuration.toMinutes() / 60.0;
        entry.setHoursWorked(BigDecimal.valueOf(hoursWorked).setScale(2, RoundingMode.HALF_UP));

        // Рассчитываем сверхурочные
        if (hoursWorked > STANDARD_WORK_HOURS) {
            double overtime = hoursWorked - STANDARD_WORK_HOURS;
            entry.setOvertimeHours(BigDecimal.valueOf(overtime).setScale(2, RoundingMode.HALF_UP));
        }

        if (request.getNotes() != null) {
            entry.setNotes(request.getNotes());
        }

        TimeEntry updatedEntry = timeEntryRepository.save(entry);
        log.info("Отметка ухода сохранена для записи {}", entryId);

        return timeEntryMapper.toDto(updatedEntry);
    }

    @Override
    @Transactional(readOnly = true)
    public TimeEntryDto getEntryById(Long id) {
        TimeEntry entry = timeEntryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Запись не найдена"));
        return timeEntryMapper.toDto(entry);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TimeEntryDto> getEntriesByEmployee(Long employeeId) {
        return timeEntryMapper.toDtoList(timeEntryRepository.findByEmployeeId(employeeId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<TimeEntryDto> getEntriesByEmployeeAndDateRange(Long employeeId, LocalDate startDate, LocalDate endDate) {
        return timeEntryMapper.toDtoList(timeEntryRepository.findByEmployeeIdAndWorkDateBetween(employeeId, startDate, endDate));
    }

    @Override
    @Transactional(readOnly = true)
    public List<TimeEntryDto> getEntriesByDateRange(LocalDate startDate, LocalDate endDate) {
        return timeEntryMapper.toDtoList(timeEntryRepository.findByDateRange(startDate, endDate));
    }

    @Override
    @Transactional(readOnly = true)
    public List<TimeEntryDto> getLateEntries(LocalDate startDate, LocalDate endDate) {
        return timeEntryMapper.toDtoList(timeEntryRepository.findByIsLateTrueAndWorkDateBetween(startDate, endDate));
    }

    @Override
    @Transactional(readOnly = true)
    public TimeReportDto getTimeReport(Long employeeId, LocalDate startDate, LocalDate endDate) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Сотрудник не найден"));

        List<TimeEntry> entries = timeEntryRepository.findByEmployeeIdAndWorkDateBetween(employeeId, startDate, endDate);

        BigDecimal totalHours = timeEntryRepository.sumHoursWorkedByEmployeeAndDateRange(employeeId, startDate, endDate);
        BigDecimal totalOvertime = timeEntryRepository.sumOvertimeHoursByEmployeeAndDateRange(employeeId, startDate, endDate);
        Long lateCount = timeEntryRepository.countLateEntriesByEmployeeAndDateRange(employeeId, startDate, endDate);

        int workDays = entries.size();
        BigDecimal avgHours = workDays > 0
                ? totalHours.divide(BigDecimal.valueOf(workDays), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        return TimeReportDto.builder()
                .employeeId(employeeId)
                .employeeName(employee.getFullName())
                .department(employee.getDepartment().getDisplayName())
                .totalHoursWorked(totalHours != null ? totalHours : BigDecimal.ZERO)
                .totalOvertimeHours(totalOvertime != null ? totalOvertime : BigDecimal.ZERO)
                .lateCount(lateCount != null ? lateCount : 0L)
                .workDaysCount(workDays)
                .averageHoursPerDay(avgHours)
                .build();
    }

    @Override
    public TimeEntryDto updateEntry(Long id, TimeEntryDto dto) {
        log.info("Обновление записи учёта времени {}", id);

        TimeEntry entry = timeEntryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Запись не найдена"));

        if (dto.getClockIn() != null) entry.setClockIn(dto.getClockIn());
        if (dto.getClockOut() != null) entry.setClockOut(dto.getClockOut());
        if (dto.getNotes() != null) entry.setNotes(dto.getNotes());

        // Пересчитываем часы если изменилось время
        if (entry.getClockIn() != null && entry.getClockOut() != null) {
            Duration workDuration = Duration.between(entry.getClockIn(), entry.getClockOut());
            double hoursWorked = workDuration.toMinutes() / 60.0;
            entry.setHoursWorked(BigDecimal.valueOf(hoursWorked).setScale(2, RoundingMode.HALF_UP));

            if (hoursWorked > STANDARD_WORK_HOURS) {
                double overtime = hoursWorked - STANDARD_WORK_HOURS;
                entry.setOvertimeHours(BigDecimal.valueOf(overtime).setScale(2, RoundingMode.HALF_UP));
            } else {
                entry.setOvertimeHours(BigDecimal.ZERO);
            }
        }

        TimeEntry updatedEntry = timeEntryRepository.save(entry);
        return timeEntryMapper.toDto(updatedEntry);
    }

    @Override
    public void deleteEntry(Long id) {
        log.info("Удаление записи учёта времени {}", id);

        if (!timeEntryRepository.existsById(id)) {
            throw new RuntimeException("Запись не найдена");
        }

        timeEntryRepository.deleteById(id);
    }
}
