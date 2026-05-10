package com.hospital.nursecall.service;

import com.hospital.nursecall.dto.CriticalAlertMessage;
import com.hospital.nursecall.entity.Call;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class AlertNotificationPublisher implements AlertNotificationPort {

    private final RabbitTemplate rabbitTemplate;

    @Value("${messaging.alert-exchange}")
    private String exchangeName;

    @Value("${messaging.alert-routing-key}")
    private String routingKey;

    @Override
    public void publish(Call call, String eventType) {
        CriticalAlertMessage message = CriticalAlertMessage.builder()
                .callId(call.getId())
                .roomName(call.getRoom().getName())
                .callTypeName(call.getCallType().getName())
                .priority(call.getCallType().getPriority())
                .status(call.getStatus())
                .sourceDeviceName(call.getSourceDevice() != null ? call.getSourceDevice().getName() : null)
                .eventType(eventType)
                .build();

        try {
            rabbitTemplate.convertAndSend(exchangeName, routingKey, message);
        } catch (Exception ex) {
            log.warn("Alert message was not published. callId={}, reason={}", call.getId(), ex.getMessage());
        }
    }
}
