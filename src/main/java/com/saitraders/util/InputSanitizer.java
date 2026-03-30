package com.saitraders.util;

import java.net.URI;

public final class InputSanitizer {

    private InputSanitizer() {
    }

    public static String sanitizeText(String value, int maxLength) {
        if (value == null) {
            return "";
        }

        String sanitized = value.trim()
                .replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "")
                .replace("<", "")
                .replace(">", "");

        return sanitized.length() > maxLength ? sanitized.substring(0, maxLength) : sanitized;
    }

    public static String sanitizeUsername(String value) {
        return sanitizeText(value, 100).replaceAll("[^A-Za-z0-9._@-]", "");
    }

    public static String sanitizePhone(String value) {
        return value == null ? "" : value.replaceAll("[^0-9]", "");
    }

    public static String sanitizeImageUrl(String value) {
        String sanitized = sanitizeText(value, 1000);
        if (sanitized.isBlank()) {
            return "";
        }

        try {
            URI uri = URI.create(sanitized);
            String scheme = uri.getScheme();
            if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
                return sanitized;
            }
        } catch (IllegalArgumentException ignored) {
        }

        throw new IllegalArgumentException("Image URL must be a valid http or https URL.");
    }
}
