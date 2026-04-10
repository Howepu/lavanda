package com.omstu.lavanda.order.controller.shift;

import com.omstu.lavanda.order.dto.shift.ShiftDto;
import com.omstu.lavanda.order.service.shift.ShiftService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/shifts")
@RequiredArgsConstructor
public class ShiftController {

    private final ShiftService shiftService;

    @PostMapping("/open")
    public ResponseEntity<ShiftDto> openShift() {
        return ResponseEntity.ok(shiftService.openShift());
    }

    @PostMapping("/close")
    public ResponseEntity<ShiftDto> closeShift() {
        return ResponseEntity.ok(shiftService.closeShift());
    }

    @GetMapping("/current")
    public ResponseEntity<ShiftDto> getCurrentShift() {
        return ResponseEntity.ok(shiftService.getCurrentShift());
    }

    @GetMapping("/reports/x")
    public ResponseEntity<ShiftDto> getXReport() {
        return ResponseEntity.ok(shiftService.getXReport());
    }
}