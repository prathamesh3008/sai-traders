package com.saitraders.config;

import com.saitraders.entity.Admin;
import com.saitraders.repository.AdminRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminPasswordInitializer implements CommandLineRunner {

    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminPasswordInitializer(AdminRepository adminRepository, PasswordEncoder passwordEncoder) {
        this.adminRepository = adminRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        adminRepository.findByUsername("admin").ifPresentOrElse(this::upgradePasswordIfNeeded, () -> {
            Admin admin = new Admin();
            admin.setUsername("admin");
            admin.setPassword(passwordEncoder.encode("admin"));
            adminRepository.save(admin);
        });
    }

    private void upgradePasswordIfNeeded(Admin admin) {
        String password = admin.getPassword() == null ? "" : admin.getPassword().trim();
        if (!(password.startsWith("$2a$") || password.startsWith("$2b$") || password.startsWith("$2y$"))) {
            admin.setPassword(passwordEncoder.encode(password.isBlank() ? "admin" : password));
            adminRepository.save(admin);
        }
    }
}
