package com.hospital.nursecall.repository;

import com.hospital.nursecall.entity.CallType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CallTypeRepository extends JpaRepository<CallType, Long> {
}
