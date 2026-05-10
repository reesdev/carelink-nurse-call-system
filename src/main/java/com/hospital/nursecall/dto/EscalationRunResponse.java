package com.hospital.nursecall.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class EscalationRunResponse {
    private Integer thresholdMinutes;
    private Integer escalatedCount;
    private List<Long> escalatedCallIds;
}
