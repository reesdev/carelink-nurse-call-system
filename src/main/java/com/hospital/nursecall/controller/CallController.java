package com.hospital.nursecall.controller;

import com.hospital.nursecall.dto.CallRequest;
import com.hospital.nursecall.dto.CallResponse;
import com.hospital.nursecall.dto.CallEventResponse;
import com.hospital.nursecall.dto.CallStatusUpdateRequest;
import com.hospital.nursecall.dto.EscalationRunResponse;
import com.hospital.nursecall.dto.EvidenceFileResponse;
import com.hospital.nursecall.service.CallService;
import com.hospital.nursecall.service.EvidenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/calls")
@RequiredArgsConstructor
public class CallController {

    private final CallService callService;
    private final EvidenceService evidenceService;

    @PostMapping
    public ResponseEntity<CallResponse> createCall(@RequestBody CallRequest request) {
        return ResponseEntity.ok(callService.createCall(request));
    }

    @GetMapping
    public ResponseEntity<List<CallResponse>> getCalls() {
        return ResponseEntity.ok(callService.getCalls());
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<CallResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody CallStatusUpdateRequest request
    ) {
        return ResponseEntity.ok(callService.updateStatus(id, request.getStatus()));
    }

    @GetMapping("/{id}/events")
    public ResponseEntity<List<CallEventResponse>> getEvents(@PathVariable Long id) {
        return ResponseEntity.ok(callService.getEvents(id));
    }

    @PostMapping("/{id}/evidence")
    public ResponseEntity<EvidenceFileResponse> uploadEvidence(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file
    ) throws IOException {
        return ResponseEntity.ok(evidenceService.uploadEvidence(id, file));
    }

    @GetMapping("/{id}/evidence")
    public ResponseEntity<List<EvidenceFileResponse>> getEvidence(@PathVariable Long id) {
        return ResponseEntity.ok(evidenceService.getEvidenceFiles(id));
    }

    @PostMapping("/escalate-overdue")
    public ResponseEntity<EscalationRunResponse> escalateOverdue(
            @RequestParam(defaultValue = "5") int thresholdMinutes
    ) {
        List<Long> escalatedIds = callService.escalateOverdueWaitingCalls(thresholdMinutes);
        return ResponseEntity.ok(EscalationRunResponse.builder()
                .thresholdMinutes(thresholdMinutes)
                .escalatedCount(escalatedIds.size())
                .escalatedCallIds(escalatedIds)
                .build());
    }
}
