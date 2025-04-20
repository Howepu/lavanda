package com.omstu.lavanda.employee.service.impl;

import com.omstu.lavanda.employee.dto.CreateWorkScheduleRequest;
import com.omstu.lavanda.employee.dto.UpdateWorkScheduleRequest;
import com.omstu.lavanda.employee.dto.WorkScheduleDto;
import com.omstu.lavanda.employee.mapper.WorkScheduleMapper;
import com.omstu.lavanda.employee.model.Department;
import com.omstu.lavanda.employee.model.Employee;
import com.omstu.lavanda.employee.model.WorkSchedule;
import com.omstu.lavanda.employee.repository.EmployeeRepository;
import com.omstu.lavanda.employee.repository.WorkScheduleRepository;
import com.omstu.lavanda.employee.service.WorkScheduleService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class WorkScheduleServiceImpl implements WorkScheduleService {

    private final WorkScheduleRepository scheduleRepository;
    private final EmployeeRepository employeeRepository;
    private final WorkScheduleMapper scheduleMapper;

    @Override
    public WorkScheduleDto createSchedule(CreateWorkScheduleRequest request) {
        log.info("Создание смены для сотрудника {} на дату {}", request.getEmployeeId(), request.getWorkDate());

        Employee employee = employeeRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new RuntimeException("Сотрудник не найден"));

        if (scheduleRepository.existsByEmployeeIdAndWorkDate(request.getEmployeeId(), request.getWorkDate())) {
            throw new RuntimeException("На эту дату уже назначена смена");
        }

        WorkSchedule schedule = scheduleMapper.toEntity(request);
        schedule.setEmployee(employee);

        WorkSchedule savedSchedule = scheduleRepository.save(schedule);
        log.info("Смена создана с ID: {}", savedSchedule.getId());

        return scheduleMapper.toDto(savedSchedule);
    }

    @Override
    @Transactional(readOnly = true)
    public WorkScheduleDto getScheduleById(Long id) {
        WorkSchedule schedule = scheduleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Смена не найдена"));
        return scheduleMapper.toDto(schedule);
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkScheduleDto> getSchedulesByEmployee(Long employeeId) {
        return scheduleMapper.toDtoList(scheduleRepository.findByEmployeeId(employeeId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkScheduleDto> getSchedulesByEmployeeAndDateRange(Long employeeId, LocalDate startDate, LocalDate endDate) {
        return scheduleMapper.toDtoList(scheduleRepository.findByEmployeeIdAndWorkDateBetween(employeeId, startDate, endDate));
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkScheduleDto> getSchedulesByDateRange(LocalDate startDate, LocalDate endDate) {
        return scheduleMapper.toDtoList(scheduleRepository.findByWorkDateBetween(startDate, endDate));
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkScheduleDto> getSchedulesByDepartmentAndDateRange(Department department, LocalDate startDate, LocalDate endDate) {
        return scheduleMapper.toDtoList(scheduleRepository.findByDepartmentAndDateRange(department, startDate, endDate));
    }

    @Override
    public WorkScheduleDto updateSchedule(Long id, UpdateWorkScheduleRequest request) {
        log.info("Обновление смены с ID: {}", id);

        WorkSchedule schedule = scheduleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Смена не найдена"));

        scheduleMapper.updateEntity(schedule, request);
        WorkSchedule updatedSchedule = scheduleRepository.save(schedule);

        log.info("Смена обновлена: {}", id);
        return scheduleMapper.toDto(updatedSchedule);
    }

    @Override
    public void deleteSchedule(Long id) {
        log.info("Удаление смены с ID: {}", id);

        if (!scheduleRepository.existsById(id)) {
            throw new RuntimeException("Смена не найдена");
        }

        scheduleRepository.deleteById(id);
        log.info("Смена удалена: {}", id);
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkScheduleDto> getSchedulesByEmployeesAndDateRange(List<Long> employeeIds, LocalDate startDate, LocalDate endDate) {
        return scheduleMapper.toDtoList(scheduleRepository.findByEmployeeIdsAndDateRange(employeeIds, startDate, endDate));
    }
}
