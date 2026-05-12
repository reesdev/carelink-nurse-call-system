package com.hospital.nursecall.service;

import com.hospital.nursecall.dto.CallRequest;
import com.hospital.nursecall.dto.CallResponse;
import com.hospital.nursecall.entity.Call;
import com.hospital.nursecall.entity.CallStatus;
import com.hospital.nursecall.entity.CallType;
import com.hospital.nursecall.entity.Device;
import com.hospital.nursecall.entity.DeviceType;
import com.hospital.nursecall.entity.Room;
import com.hospital.nursecall.repository.CallEventRepository;
import com.hospital.nursecall.repository.CallRepository;
import com.hospital.nursecall.repository.CallTypeRepository;
import com.hospital.nursecall.repository.DeviceRepository;
import com.hospital.nursecall.repository.RoomRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CallServiceTest {

    @Mock
    private CallRepository callRepository;

    @Mock
    private RoomRepository roomRepository;

    @Mock
    private CallTypeRepository callTypeRepository;

    @Mock
    private DeviceRepository deviceRepository;

    @Mock
    private CallEventRepository callEventRepository;

    @Mock
    private AlertNotificationPort alertNotificationPort;

    @InjectMocks
    private CallService callService;

    @Test
    void createCall_shouldMarkEmergencyAndRecordEvent_whenPriorityIsCritical() {
        Room room = Room.builder().id(1L).name("ICU 01").location("2F").build();
        CallType callType = CallType.builder().id(1L).name("Emergency Call").priority(10).color("red").build();
        Device device = Device.builder()
                .id(1L)
                .code("CP-ICU-01")
                .name("ICU Call Point")
                .type(DeviceType.EMERGENCY_BUTTON)
                .room(room)
                .build();

        CallRequest request = CallRequest.builder()
                .roomId(1L)
                .callTypeId(1L)
                .sourceDeviceId(1L)
                .notes("Patient needs immediate support")
                .build();

        when(roomRepository.findById(1L)).thenReturn(Optional.of(room));
        when(callTypeRepository.findById(1L)).thenReturn(Optional.of(callType));
        when(deviceRepository.findById(1L)).thenReturn(Optional.of(device));
        when(callRepository.save(any(Call.class))).thenAnswer(invocation -> {
            Call call = invocation.getArgument(0);
            call.setId(99L);
            call.setCreatedAt(Timestamp.from(Instant.now()));
            return call;
        });

        CallResponse response = callService.createCall(request);

        assertEquals(99L, response.getId());
        assertEquals(CallStatus.WAITING, response.getStatus());
        assertEquals(true, response.getIsEmergency());
        assertEquals("ICU Call Point", response.getSourceDeviceName());
        verify(callEventRepository).save(any());
    }

    @Test
    void updateStatus_shouldRejectInvalidTransition_whenWaitingGoesDirectlyToResolved() {
        Call call = Call.builder()
                .id(1L)
                .status(CallStatus.WAITING)
                .room(Room.builder().id(1L).name("Room").build())
                .callType(CallType.builder().id(1L).name("Normal").priority(1).color("blue").build())
                .isEmergency(false)
                .createdAt(Timestamp.from(Instant.now()))
                .build();

        when(callRepository.findById(1L)).thenReturn(Optional.of(call));

        assertThrows(IllegalStateException.class, () -> callService.updateStatus(1L, CallStatus.RESOLVED));
        verify(callRepository, never()).save(any());
    }

    @Test
    void escalateOverdueWaitingCalls_shouldEscalateAndReturnCallIds() {
        Call call = Call.builder()
                .id(7L)
                .status(CallStatus.WAITING)
                .isEmergency(false)
                .room(Room.builder().id(1L).name("Room").build())
                .callType(CallType.builder().id(1L).name("Normal").priority(1).color("blue").build())
                .createdAt(Timestamp.from(Instant.now().minusSeconds(600)))
                .build();

        when(callRepository.findByStatusInAndCreatedAtBefore(any(), any())).thenReturn(List.of(call));
        when(callRepository.save(any(Call.class))).thenAnswer(invocation -> invocation.getArgument(0));

        List<Long> ids = callService.escalateOverdueWaitingCalls(5);

        assertEquals(List.of(7L), ids);
        assertEquals(CallStatus.ESCALATED, call.getStatus());
        assertEquals(true, call.getIsEmergency());
        ArgumentCaptor<Call> captor = ArgumentCaptor.forClass(Call.class);
        verify(callRepository).save(captor.capture());
        assertNotNull(captor.getValue());
        verify(callEventRepository).save(any());
    }
}
