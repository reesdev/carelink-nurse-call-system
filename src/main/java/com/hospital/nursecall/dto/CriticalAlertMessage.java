package com.hospital.nursecall.dto;

import com.hospital.nursecall.entity.CallStatus;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CriticalAlertMessage {
    private Long callId;
    private String roomName;
    private String callTypeName;
    private Integer priority;
    private CallStatus status;
    private String sourceDeviceName;
    private String eventType;
}
