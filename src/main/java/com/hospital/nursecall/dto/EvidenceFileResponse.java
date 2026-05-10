package com.hospital.nursecall.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class EvidenceFileResponse {
    private Long id;
    private Long callId;
    private String originalFileName;
    private String storedFileName;
    private String contentType;
    private Long fileSize;
    private String uploadedBy;
    private LocalDateTime uploadedAt;
}
