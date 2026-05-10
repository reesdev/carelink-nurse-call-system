package com.hospital.nursecall.dto;

import com.hospital.nursecall.entity.CallStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class CallStatusUpdateRequest {
    private CallStatus status;
}
