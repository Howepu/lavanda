package com.omstu.lavanda.order.repository.shift;

import com.omstu.lavanda.order.model.shift.Shift;
import com.omstu.lavanda.order.model.shift.ShiftStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ShiftRepository extends JpaRepository<Shift, Long> {
    Optional<Shift> findFirstByStatusOrderByOpenedAtDesc(ShiftStatus status);
}