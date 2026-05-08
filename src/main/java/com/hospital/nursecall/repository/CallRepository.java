package com.hospital.nursecall.repository;

import com.hospital.nursecall.entity.Call;
import com.hospital.nursecall.entity.CallStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.sql.Timestamp;
import java.util.List;

public interface CallRepository extends JpaRepository<Call, Long> {
    List<Call> findByStatusInAndCreatedAtBefore(List<CallStatus> statuses, Timestamp createdBefore);
}
