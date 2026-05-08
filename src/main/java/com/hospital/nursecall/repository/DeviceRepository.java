package com.hospital.nursecall.repository;

import com.hospital.nursecall.entity.Device;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeviceRepository extends JpaRepository<Device, Long> {
}
