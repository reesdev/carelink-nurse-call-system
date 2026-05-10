package com.hospital.nursecall.dto;

import com.hospital.nursecall.entity.CallStatus;
import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class CallResponse {
    private Long id;
    private Long roomId;
    private String roomName;
    private Long callTypeId;
    private String callTypeName;
    private Long sourceDeviceId;
    private String sourceDeviceName;
    private String sourceDeviceType;
    private Integer priority;
    private String color;
    private Boolean isEmergency;
    private CallStatus status;
    private String notes;
    private String assignedTo;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime acknowledgedAt;
    private LocalDateTime resolvedAt;
}
