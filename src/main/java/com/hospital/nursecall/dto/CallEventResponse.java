package com.hospital.nursecall.dto;

import com.hospital.nursecall.entity.CallStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class CallEventResponse {
    private Long id;
    private Long callId;
    private CallStatus status;
    private String eventType;
    private String actor;
    private String detail;
    private LocalDateTime createdAt;
}
