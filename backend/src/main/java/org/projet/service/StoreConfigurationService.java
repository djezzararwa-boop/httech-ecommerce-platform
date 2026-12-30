package org.projet.service;

import org.projet.entity.StoreConfiguration;

import java.time.LocalDateTime;

public interface StoreConfigurationService {
    public StoreConfiguration getConfiguration();
    public StoreConfiguration updateConfiguration(Double discount, LocalDateTime startDate, LocalDateTime endDate);
}
