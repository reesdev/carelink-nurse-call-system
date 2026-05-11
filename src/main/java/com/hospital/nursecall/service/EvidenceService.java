package com.hospital.nursecall.service;

import com.hospital.nursecall.dto.EvidenceFileResponse;
import com.hospital.nursecall.entity.Call;
import com.hospital.nursecall.entity.EvidenceFile;
import com.hospital.nursecall.repository.CallRepository;
import com.hospital.nursecall.repository.EvidenceFileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class EvidenceService {

    private final CallRepository callRepository;
    private final EvidenceFileRepository evidenceFileRepository;

    @Value("${storage.evidence-dir:uploads/evidence}")
    private String evidenceDir;

    public EvidenceFileResponse uploadEvidence(Long callId, MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("Evidence file cannot be empty");
        }

        Call call = callRepository.findById(callId)
                .orElseThrow(() -> new IllegalArgumentException("Call not found"));

        String originalFileName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "evidence";
        String extension = "";
        int extensionIndex = originalFileName.lastIndexOf('.');
        if (extensionIndex >= 0) {
            extension = originalFileName.substring(extensionIndex);
        }

        String storedFileName = callId + "-" + UUID.randomUUID() + extension;
        Path targetPath = Path.of(evidenceDir, storedFileName);
        Files.createDirectories(targetPath.getParent());
        Files.write(targetPath, file.getBytes());

        EvidenceFile evidenceFile = EvidenceFile.builder()
                .call(call)
                .originalFileName(originalFileName)
                .storedFileName(storedFileName)
                .filePath(targetPath.toString())
                .contentType(file.getContentType())
                .fileSize(file.getSize())
                .uploadedBy(currentActor())
                .build();

        return mapToResponse(evidenceFileRepository.save(evidenceFile));
    }

    public List<EvidenceFileResponse> getEvidenceFiles(Long callId) {
        return evidenceFileRepository.findByCallIdOrderByUploadedAtDesc(callId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    private EvidenceFileResponse mapToResponse(EvidenceFile evidenceFile) {
        return EvidenceFileResponse.builder()
                .id(evidenceFile.getId())
                .callId(evidenceFile.getCall().getId())
                .originalFileName(evidenceFile.getOriginalFileName())
                .storedFileName(evidenceFile.getStoredFileName())
                .contentType(evidenceFile.getContentType())
                .fileSize(evidenceFile.getFileSize())
                .uploadedBy(evidenceFile.getUploadedBy())
                .uploadedAt(evidenceFile.getUploadedAt() != null ? evidenceFile.getUploadedAt().toLocalDateTime() : null)
                .build();
    }

    private String currentActor() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getName() == null) {
            return "system";
        }
        return authentication.getName();
    }
}
