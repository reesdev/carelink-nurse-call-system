package com.hospital.nursecall.config;

import com.hospital.nursecall.entity.Device;
import com.hospital.nursecall.entity.DeviceType;
import com.hospital.nursecall.entity.Role;
import com.hospital.nursecall.entity.Room;
import com.hospital.nursecall.entity.User;
import com.hospital.nursecall.repository.DeviceRepository;
import com.hospital.nursecall.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
@RequiredArgsConstructor
public class DataSeeder {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final com.hospital.nursecall.repository.RoomRepository roomRepository;
    private final com.hospital.nursecall.repository.CallTypeRepository callTypeRepository;
    private final DeviceRepository deviceRepository;

    @Bean
    public CommandLineRunner initData() {
        return args -> seedDatabase();
    }

    @SuppressWarnings("null")
    private void seedDatabase() {
        if (userRepository.count() == 0) {
            User admin = User.builder()
                    .username("admin")
                    .password(passwordEncoder.encode("123"))
                    .role(Role.ADMIN)
                    .build();

            User nurse = User.builder()
                    .username("nurse")
                    .password(passwordEncoder.encode("123"))
                    .role(Role.NURSE)
                    .build();

            User technician = User.builder()
                    .username("technician")
                    .password(passwordEncoder.encode("123"))
                    .role(Role.TECHNICIAN)
                    .build();

            User manager = User.builder()
                    .username("manager")
                    .password(passwordEncoder.encode("123"))
                    .role(Role.MANAGER)
                    .build();

            userRepository.save(admin);
            userRepository.save(nurse);
            userRepository.save(technician);
            userRepository.save(manager);
        }

        if (roomRepository.count() == 0) {
            roomRepository.save(
                    com.hospital.nursecall.entity.Room.builder().name("Kamar Mawar 01").location("Lantai 1").build());
            roomRepository.save(
                    com.hospital.nursecall.entity.Room.builder().name("Kamar Melati 02").location("Lantai 1").build());
            roomRepository.save(
                    com.hospital.nursecall.entity.Room.builder().name("Kamar Anggrek 01").location("Lantai 2").build());
        }

        if (callTypeRepository.count() == 0) {
            callTypeRepository.save(com.hospital.nursecall.entity.CallType.builder().name("Normal Call").priority(1)
                    .color("blue").build());
            callTypeRepository.save(com.hospital.nursecall.entity.CallType.builder().name("Toilet Call").priority(5)
                    .color("yellow").build());
            callTypeRepository.save(com.hospital.nursecall.entity.CallType.builder().name("Emergency Call").priority(10)
                    .color("red").build());
        }

        if (deviceRepository.count() == 0 && roomRepository.count() > 0) {
            Room room = roomRepository.findAll().get(0);
            deviceRepository.save(Device.builder()
                    .code("CP-MWR-01")
                    .name("Mawar 01 Bedside Call Point")
                    .type(DeviceType.CALL_POINT)
                    .ipAddress("10.10.1.21")
                    .integrationChannel("RS485-to-IP gateway")
                    .room(room)
                    .build());
            deviceRepository.save(Device.builder()
                    .code("PGW-01")
                    .name("Main Paging Gateway")
                    .type(DeviceType.PAGING_GATEWAY)
                    .ipAddress("10.10.1.10")
                    .integrationChannel("PABX / IVR paging")
                    .build());
            deviceRepository.save(Device.builder()
                    .code("BCAST-01")
                    .name("Broadcast Message Service")
                    .type(DeviceType.BROADCAST_SERVICE)
                    .ipAddress("10.10.1.12")
                    .integrationChannel("Internal HTTP service")
                    .build());
        }
    }
}
