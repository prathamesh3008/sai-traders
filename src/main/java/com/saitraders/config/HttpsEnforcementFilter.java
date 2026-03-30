package com.saitraders.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class HttpsEnforcementFilter extends OncePerRequestFilter {

    @Value("${app.security.force-https:false}")
    private boolean forceHttps;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String forwardedProto = request.getHeader("X-Forwarded-Proto");
        boolean secureRequest = request.isSecure() || "https".equalsIgnoreCase(forwardedProto);

        if (forceHttps && !secureRequest) {
            String query = request.getQueryString();
            String redirectUrl = "https://" + request.getServerName() + request.getRequestURI()
                    + (query == null ? "" : "?" + query);
            response.sendRedirect(redirectUrl);
            return;
        }

        filterChain.doFilter(request, response);
    }
}
