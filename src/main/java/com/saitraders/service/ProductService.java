package com.saitraders.service;

import com.saitraders.entity.Product;
import com.saitraders.repository.ProductRepository;
import com.saitraders.util.InputSanitizer;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ProductService {

    @Autowired
    private ProductRepository productRepository;

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    public List<Product> searchProducts(String keyword) {
        String safeKeyword = InputSanitizer.sanitizeText(keyword, 100);
        return safeKeyword.isBlank()
                ? productRepository.findAll()
                : productRepository.findByNameContainingIgnoreCase(safeKeyword);
    }

    public Optional<Product> getProductById(Long id) {
        return productRepository.findById(id);
    }

    public Product saveProduct(Product product) {
        if (product == null) {
            throw new IllegalArgumentException("Product is required.");
        }

        product.setName(InputSanitizer.sanitizeText(product.getName(), 255));
        product.setImageUrl(InputSanitizer.sanitizeImageUrl(product.getImageUrl()));
        return productRepository.save(product);
    }

    public void deleteProduct(Long id) {
        productRepository.deleteById(id);
    }

    public long getTotalProducts() {
        return productRepository.count();
    }

    public long getLowStockCount() {
        return productRepository.findAll().stream()
                .filter(p -> p.getStock() < 50)
                .count();
    }
}
