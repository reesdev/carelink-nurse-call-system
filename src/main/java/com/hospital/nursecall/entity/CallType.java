package com.hospital.nursecall.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "call_types")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CallType {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(nullable = false)
    private Integer priority;

    @Column(nullable = false)
    private String color;
}
