package com.hospital.nursecall.controller;

import com.hospital.nursecall.entity.Device;
import com.hospital.nursecall.entity.CallType;
import com.hospital.nursecall.entity.Room;
import com.hospital.nursecall.repository.CallTypeRepository;
import com.hospital.nursecall.repository.DeviceRepository;
import com.hospital.nursecall.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@SuppressWarnings("null")
public class MasterDataController {

    private final RoomRepository roomRepository;
    private final CallTypeRepository callTypeRepository;
    private final DeviceRepository deviceRepository;

    @GetMapping("/rooms")
    @Cacheable("rooms")
    public ResponseEntity<List<Room>> getRooms() {
        return ResponseEntity.ok(roomRepository.findAll());
    }

    @PostMapping("/rooms")
    @CacheEvict(value = "rooms", allEntries = true)
    public ResponseEntity<Room> createRoom(@RequestBody Room room) {
        return ResponseEntity.ok(roomRepository.save(room));
    }

    @GetMapping("/call-types")
    @Cacheable("callTypes")
    public ResponseEntity<List<CallType>> getCallTypes() {
        return ResponseEntity.ok(callTypeRepository.findAll());
    }

    @PostMapping("/call-types")
    @CacheEvict(value = "callTypes", allEntries = true)
    public ResponseEntity<CallType> createCallType(@RequestBody CallType callType) {
        return ResponseEntity.ok(callTypeRepository.save(callType));
    }

    @GetMapping("/devices")
    @Cacheable("devices")
    public ResponseEntity<List<Device>> getDevices() {
        return ResponseEntity.ok(deviceRepository.findAll());
    }

    @PostMapping("/devices")
    @CacheEvict(value = "devices", allEntries = true)
    public ResponseEntity<Device> createDevice(@RequestBody Device device) {
        return ResponseEntity.ok(deviceRepository.save(device));
    }
}
