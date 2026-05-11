package com.hospital.nursecall.service;

import com.hospital.nursecall.dto.CallRequest;
import com.hospital.nursecall.dto.CallEventResponse;
import com.hospital.nursecall.entity.Call;
import com.hospital.nursecall.entity.CallEvent;
import com.hospital.nursecall.entity.CallStatus;
import com.hospital.nursecall.entity.Device;
import com.hospital.nursecall.repository.CallRepository;
import com.hospital.nursecall.repository.CallEventRepository;
import com.hospital.nursecall.repository.DeviceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;

import com.hospital.nursecall.dto.CallResponse;
import com.hospital.nursecall.entity.Room;
import com.hospital.nursecall.entity.CallType;
import com.hospital.nursecall.repository.RoomRepository;
import com.hospital.nursecall.repository.CallTypeRepository;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class CallService {

    private final CallRepository callRepository;
    private final RoomRepository roomRepository;
    private final CallTypeRepository callTypeRepository;
    private final DeviceRepository deviceRepository;
    private final CallEventRepository callEventRepository;
    private final AlertNotificationPort alertNotificationPort;

    private CallResponse mapToResponse(Call call) {
        return CallResponse.builder()
                .id(call.getId())
                .roomId(call.getRoom().getId())
                .roomName(call.getRoom().getName())
                .callTypeId(call.getCallType().getId())
                .callTypeName(call.getCallType().getName())
                .sourceDeviceId(call.getSourceDevice() != null ? call.getSourceDevice().getId() : null)
                .sourceDeviceName(call.getSourceDevice() != null ? call.getSourceDevice().getName() : null)
                .sourceDeviceType(call.getSourceDevice() != null ? call.getSourceDevice().getType().name() : null)
                .priority(call.getCallType().getPriority())
                .color(call.getCallType().getColor())
                .isEmergency(call.getIsEmergency())
                .status(call.getStatus())
                .notes(call.getNotes())
                .assignedTo(call.getAssignedTo())
                .createdAt(call.getCreatedAt().toLocalDateTime())
                .updatedAt(call.getUpdatedAt() != null ? call.getUpdatedAt().toLocalDateTime() : null)
                .acknowledgedAt(call.getAcknowledgedAt() != null ? call.getAcknowledgedAt().toLocalDateTime() : null)
                .resolvedAt(call.getResolvedAt() != null ? call.getResolvedAt().toLocalDateTime() : null)
                .build();
    }

    @Transactional
    public CallResponse createCall(CallRequest request) {
        Room room = roomRepository.findById(request.getRoomId())
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
        CallType callType = callTypeRepository.findById(request.getCallTypeId())
                .orElseThrow(() -> new IllegalArgumentException("Call Type not found"));
        Device device = null;
        if (request.getSourceDeviceId() != null) {
            device = deviceRepository.findById(request.getSourceDeviceId())
                    .orElseThrow(() -> new IllegalArgumentException("Source device not found"));
        }

        Call call = Call.builder()
                .room(room)
                .callType(callType)
                .sourceDevice(device)
                .status(CallStatus.WAITING)
                .isEmergency(callType.getPriority() >= 10)
                .notes(request.getNotes())
                .build();
        Call savedCall = callRepository.save(call);
        recordEvent(savedCall, "CALL_RECEIVED", "New call received from " + room.getName());
        alertNotificationPort.publish(savedCall, "CALL_RECEIVED");
        return mapToResponse(savedCall);
    }

    public List<CallResponse> getCalls() {
        Sort sort = Sort.by(Sort.Direction.DESC, "callType.priority")
                .and(Sort.by(Sort.Direction.ASC, "createdAt"));
        return callRepository.findAll(sort).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public CallResponse updateStatus(Long callId, CallStatus newStatus) {
        Call call = callRepository.findById(callId)
                .orElseThrow(() -> new IllegalArgumentException("Call not found"));

        CallStatus currentStatus = call.getStatus();

        if (!isValidTransition(currentStatus, newStatus)) {
            throw new IllegalStateException("Invalid state transition from " + currentStatus + " to " + newStatus);
        }

        call.setStatus(newStatus);
        Timestamp now = Timestamp.from(Instant.now());
        if (newStatus == CallStatus.ACKNOWLEDGED) {
            call.setAcknowledgedAt(now);
            call.setAssignedTo(currentActor());
        }
        if (newStatus == CallStatus.RESOLVED) {
            call.setResolvedAt(now);
        }
        if (newStatus == CallStatus.ESCALATED) {
            call.setIsEmergency(true);
        }

        Call savedCall = callRepository.save(call);
        recordEvent(savedCall, "STATUS_CHANGED", "Status changed from " + currentStatus + " to " + newStatus);
        if (newStatus == CallStatus.ESCALATED) {
            alertNotificationPort.publish(savedCall, "CALL_ESCALATED");
        }
        return mapToResponse(savedCall);
    }

    @Transactional
    public List<Long> escalateOverdueWaitingCalls(int thresholdMinutes) {
        Timestamp createdBefore = Timestamp.from(Instant.now().minusSeconds(thresholdMinutes * 60L));
        List<Call> overdueCalls = callRepository.findByStatusInAndCreatedAtBefore(
                List.of(CallStatus.WAITING, CallStatus.ACKNOWLEDGED),
                createdBefore
        );
        return overdueCalls.stream()
                .map(call -> {
                    CallStatus previousStatus = call.getStatus();
                    call.setStatus(CallStatus.ESCALATED);
                    call.setIsEmergency(true);
                    Call savedCall = callRepository.save(call);
                    recordEvent(savedCall, "AUTO_ESCALATED",
                            "Auto-escalated from " + previousStatus + " after " + thresholdMinutes + " minutes");
                    alertNotificationPort.publish(savedCall, "AUTO_ESCALATED");
                    return savedCall.getId();
                })
                .toList();
    }

    public List<CallEventResponse> getEvents(Long callId) {
        return callEventRepository.findByCallIdOrderByCreatedAtAsc(callId).stream()
                .map(event -> CallEventResponse.builder()
                        .id(event.getId())
                        .callId(event.getCall().getId())
                        .status(event.getStatus())
                        .eventType(event.getEventType())
                        .actor(event.getActor())
                        .detail(event.getDetail())
                        .createdAt(event.getCreatedAt().toLocalDateTime())
                        .build())
                .toList();
    }

    private boolean isValidTransition(CallStatus currentStatus, CallStatus newStatus) {
        return switch (currentStatus) {
            case WAITING -> newStatus == CallStatus.ACKNOWLEDGED;
            case ACKNOWLEDGED -> newStatus == CallStatus.IN_PROGRESS;
            case IN_PROGRESS -> newStatus == CallStatus.RESOLVED || newStatus == CallStatus.ESCALATED;
            case ESCALATED -> newStatus == CallStatus.RESOLVED;
            case RESOLVED -> false; // Terminal state
        };
    }

    private void recordEvent(Call call, String eventType, String detail) {
        callEventRepository.save(CallEvent.builder()
                .call(call)
                .status(call.getStatus())
                .eventType(eventType)
                .actor(currentActor())
                .detail(detail)
                .build());
    }

    private String currentActor() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getName() == null) {
            return "system";
        }
        return authentication.getName();
    }
}
