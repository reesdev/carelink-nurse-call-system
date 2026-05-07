package com.hospital.nursecall.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.sql.Timestamp;

@Entity
@Table(name = "call_events")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CallEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "call_id")
    private Call call;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CallStatus status;

    @Column(nullable = false)
    private String eventType;

    private String actor;

    @Column(length = 1000)
    private String detail;

    @CreationTimestamp
    @Column(updatable = false)
    private Timestamp createdAt;
}
