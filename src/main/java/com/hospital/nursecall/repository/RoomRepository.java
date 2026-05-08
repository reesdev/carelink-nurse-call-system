package com.hospital.nursecall.repository;

import com.hospital.nursecall.entity.Room;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomRepository extends JpaRepository<Room, Long> {
}
