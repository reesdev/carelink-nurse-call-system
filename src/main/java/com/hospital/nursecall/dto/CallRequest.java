package com.hospital.nursecall.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class CallRequest {
    private Long roomId;
    private Long callTypeId;
    private Long sourceDeviceId;
    private String notes;
}
