package com.hospital.nursecall.repository;

import com.hospital.nursecall.entity.EvidenceFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EvidenceFileRepository extends JpaRepository<EvidenceFile, Long> {
    List<EvidenceFile> findByCallIdOrderByUploadedAtDesc(Long callId);
}
