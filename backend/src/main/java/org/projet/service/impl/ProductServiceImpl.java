package org.projet.service.impl;

import lombok.RequiredArgsConstructor;
import org.projet.dto.product.ProductAdminResponseDTO;
import org.projet.dto.product.ProductRequest;
import org.projet.entity.Category;
import org.projet.entity.Product;
import org.projet.entity.ProductType;
import org.projet.repository.CategoryRepository;
import org.projet.repository.ProductRepository;
import org.projet.service.ProductService;
import org.springframework.stereotype.Service;
import org.projet.mapper.ProductMapper;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory; // 🌟 Import pour les logs

import java.time.LocalDateTime;
import java.util.List;

import org.projet.exception.ProductNotFoundException;
import org.projet.exception.ProductAlreadyExistsException;
import org.projet.exception.CategoryNotFoundException;

@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {


    private static final Logger logger = LoggerFactory.getLogger(ProductServiceImpl.class);

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductMapper productMapper;

    @Override
    public ProductAdminResponseDTO create(ProductRequest request) {
        logger.info("Tentative de création d'un produit avec le SKU : {}", request.getSku());

        if (productRepository.existsBySku(request.getSku())) {
            logger.warn("Échec de création : Le SKU existe déjà -> {}", request.getSku());
            throw new ProductAlreadyExistsException(request.getSku());
        }

        Product product = new Product();
        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setOldPrice(request.getOldPrice());
        product.setSku(request.getSku());
        product.setImageUrl(request.getImageUrl());

        ProductType productType = request.getType() != null ? request.getType() : ProductType.HARDWARE;
        product.setType(productType);

        if (productType == ProductType.SOFTWARE) {
            product.setStock(0);
            product.setBrand(null);
            product.setVideoDemoUrl(request.getVideoDemoUrl());
            product.setTrialDownloadUrl(request.getTrialDownloadUrl());
            product.setHasTrialVersion(request.isHasTrialVersion());

            if (request.getCategoryId() != null) {
                Category category = categoryRepository.findById(request.getCategoryId())
                        .orElseThrow(() -> new CategoryNotFoundException(request.getCategoryId()));
                product.setCategory(category);
            } else {
                product.setCategory(null);
            }
        } else {
            if (request.getCategoryId() == null) {
                throw new IllegalArgumentException("La catégorie est obligatoire pour les produits physiques (Hardware).");
            }

            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new CategoryNotFoundException(request.getCategoryId()));

            product.setCategory(category);
            product.setStock(request.getStock() != null ? request.getStock() : 0);
            product.setBrand(request.getBrand());

            product.setVideoDemoUrl(null);
            product.setTrialDownloadUrl(null);
            product.setHasTrialVersion(false);
        }

        product.setCreatedAt(LocalDateTime.now());
        product.setUpdatedAt(LocalDateTime.now());

        Product savedProduct = productRepository.save(product);
        logger.info("Produit créé avec succès (ID: {}, SKU: {})", savedProduct.getId(), savedProduct.getSku());

        return productMapper.toAdminDTO(savedProduct);
    }

    @Override
    public ProductAdminResponseDTO update(Long id, ProductRequest request) {
        logger.info("Mise à jour complète du produit ID : {}", id);
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setOldPrice(request.getOldPrice());
        product.setSku(request.getSku());
        product.setImageUrl(request.getImageUrl());
        product.setType(request.getType());

        if (request.getType() == ProductType.SOFTWARE) {
            product.setStock(0);
            product.setBrand(null);
            product.setVideoDemoUrl(request.getVideoDemoUrl());
            product.setTrialDownloadUrl(request.getTrialDownloadUrl());
            product.setHasTrialVersion(request.isHasTrialVersion());

            if (request.getCategoryId() != null) {
                Category category = categoryRepository.findById(request.getCategoryId())
                        .orElseThrow(() -> new CategoryNotFoundException(request.getCategoryId()));
                product.setCategory(category);
            } else {
                product.setCategory(null);
            }
        } else {
            if (request.getCategoryId() == null) {
                throw new IllegalArgumentException("La catégorie est obligatoire pour les produits physiques.");
            }
            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new CategoryNotFoundException(request.getCategoryId()));

            product.setCategory(category);
            product.setStock(request.getStock());
            product.setBrand(request.getBrand());

            product.setVideoDemoUrl(null);
            product.setTrialDownloadUrl(null);
            product.setHasTrialVersion(false);
        }

        product.setUpdatedAt(LocalDateTime.now());
        Product updatedProduct = productRepository.save(product);
        logger.info("Produit mis à jour avec succès (ID: {})", id);

        return productMapper.toAdminDTO(updatedProduct);
    }

    @Override
    public ProductAdminResponseDTO updatePartial(Long id, ProductRequest request) {
        logger.info("Mise à jour partielle (PATCH) du produit ID : {}", id);
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        if (request.getName() != null) product.setName(request.getName());
        if (request.getDescription() != null) product.setDescription(request.getDescription());
        if (request.getPrice() != null) product.setPrice(request.getPrice());
        if (request.getOldPrice() != null) product.setOldPrice(request.getOldPrice());
        if (request.getImageUrl() != null) product.setImageUrl(request.getImageUrl());

        if (request.getSku() != null) {
            if (productRepository.existsBySkuAndIdNot(request.getSku(), id)) {
                logger.warn("Échec de mise à jour du SKU : Le SKU {} est déjà utilisé par un autre produit", request.getSku());
                throw new ProductAlreadyExistsException(request.getSku());
            }
            product.setSku(request.getSku());
        }

        if (request.getType() != null) product.setType(request.getType());

        if (product.getType() == ProductType.SOFTWARE) {
            product.setStock(0);
            product.setBrand(null);
            if (request.getVideoDemoUrl() != null) product.setVideoDemoUrl(request.getVideoDemoUrl());
            if (request.getTrialDownloadUrl() != null) product.setTrialDownloadUrl(request.getTrialDownloadUrl());
            product.setHasTrialVersion(request.isHasTrialVersion());

            if (request.getCategoryId() != null) {
                Category category = categoryRepository.findById(request.getCategoryId())
                        .orElseThrow(() -> new CategoryNotFoundException(request.getCategoryId()));
                product.setCategory(category);
            }
        } else {
            if (request.getStock() != null) product.setStock(request.getStock());
            if (request.getBrand() != null) product.setBrand(request.getBrand());
            if (request.getCategoryId() != null) {
                Category category = categoryRepository.findById(request.getCategoryId())
                        .orElseThrow(() -> new CategoryNotFoundException(request.getCategoryId()));
                product.setCategory(category);
            }
            product.setVideoDemoUrl(null);
            product.setTrialDownloadUrl(null);
            product.setHasTrialVersion(false);
        }

        product.setUpdatedAt(LocalDateTime.now());
        Product savedProduct = productRepository.save(product);
        logger.info("Produit partiellement mis à jour avec succès (ID: {})", id);

        return productMapper.toAdminDTO(savedProduct);
    }

    @Override
    public ProductAdminResponseDTO getById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Product Not Found"));
        return productMapper.toAdminDTO(product);
    }

    @Override
    public List<ProductAdminResponseDTO> getAll() {
        return productRepository.findAll()
                .stream()
                .map(productMapper::toAdminDTO)
                .toList();
    }

    @Override
    public void delete(Long id) {
        logger.warn("Suppression demandée pour le produit ID : {}", id);
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException("Product Not Found"));
        productRepository.delete(product);
        logger.info("Produit supprimé avec succès (ID: {})", id);
    }

    @Override
    public List<ProductAdminResponseDTO> searchByName(String name) {
        return productRepository.findByNameContainingIgnoreCase(name).stream()
                .map(productMapper::toAdminDTO)
                .toList();
    }

    @Override
    public List<ProductAdminResponseDTO> getByCategory(Long categoryId) {
        return productRepository.findByCategoryId(categoryId).stream()
                .map(productMapper::toAdminDTO)
                .toList();
    }
}