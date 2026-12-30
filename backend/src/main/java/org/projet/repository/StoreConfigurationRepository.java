package org.projet.repository;

import org.projet.entity.StoreConfiguration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StoreConfigurationRepository extends JpaRepository<StoreConfiguration, Long> {
}