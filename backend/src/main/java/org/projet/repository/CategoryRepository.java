package org.projet.repository;

import org.projet.entity.Category;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {
    boolean existsByName(String name);

    @EntityGraph(attributePaths = {"products"})
    @Override
    List<Category> findAll();

    @EntityGraph(attributePaths = {"products"})
    @Override
    Optional<Category> findById(Long id);
}