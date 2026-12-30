package org.projet.controller.admin;

import lombok.RequiredArgsConstructor;
import org.projet.entity.StoreConfiguration;
import org.projet.service.impl.StoreConfigurationServiceImpl;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/configurations")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
public class AdminConfigurationController {

    private final StoreConfigurationServiceImpl storeConfigurationService;

    @GetMapping
    public ResponseEntity<StoreConfiguration> getConfiguration() {
        StoreConfiguration config = storeConfigurationService.getConfiguration();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noCache())
                .body(config);
    }

    @PutMapping
    public ResponseEntity<StoreConfiguration> updateConfiguration(@RequestBody StoreConfiguration request) {
        StoreConfiguration updatedConfig = storeConfigurationService.updateConfiguration(
                request.getMemberDiscount(),
                request.getDiscountStartDate(),
                request.getDiscountEndDate()
        );
        return ResponseEntity.ok(updatedConfig);
    }
}