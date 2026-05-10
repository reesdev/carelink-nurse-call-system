package com.hospital.nursecall.service;

import com.hospital.nursecall.entity.Call;

public interface AlertNotificationPort {
    void publish(Call call, String eventType);
}
