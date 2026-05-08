package com.hospital.nursecall.repository;

import com.hospital.nursecall.entity.CallEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CallEventRepository extends JpaRepository<CallEvent, Long> {
    List<CallEvent> findByCallIdOrderByCreatedAtAsc(Long callId);
}
