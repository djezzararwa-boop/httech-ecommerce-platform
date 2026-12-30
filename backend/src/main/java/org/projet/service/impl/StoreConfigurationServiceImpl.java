package org.projet.service.impl;

import lombok.RequiredArgsConstructor;
import org.projet.entity.StoreConfiguration;
import org.projet.repository.StoreConfigurationRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class StoreConfigurationServiceImpl {

    private final StoreConfigurationRepository repository;

    public StoreConfiguration getConfiguration() {
        StoreConfiguration config = repository.findAll().stream().findFirst().orElseGet(() -> {
            StoreConfiguration defaultConfig = new StoreConfiguration();
            defaultConfig.setMemberDiscount(0.0);
            return repository.save(defaultConfig);
        });

        if (config.getDiscountEndDate() != null && LocalDateTime.now().isAfter(config.getDiscountEndDate())) {
            if (config.getMemberDiscount() > 0.0) {
                config.setMemberDiscount(0.0);
                repository.save(config);
            }
        }

        return config;
    }

    public StoreConfiguration updateConfiguration(Double discount, LocalDateTime startDate, LocalDateTime endDate) {
        StoreConfiguration config = getConfiguration();
        config.setMemberDiscount(discount);
        config.setDiscountStartDate(startDate);
        config.setDiscountEndDate(endDate);
        return repository.save(config);
    }
}