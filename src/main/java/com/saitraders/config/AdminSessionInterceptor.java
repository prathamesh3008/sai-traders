package com.saitraders.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.time.Duration;

@Component
public class AdminSessionInterceptor implements HandlerInterceptor {

    private static final long SESSION_TIMEOUT_MILLIS = Duration.ofMinutes(15).toMillis();

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        String uri = request.getRequestURI();
        if (!uri.startsWith("/admin") || uri.startsWith("/admin/login") || uri.startsWith("/admin/logout")) {
            return true;
        }

        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("admin") == null) {
            return reject(request, response);
        }

        Long lastActivity = session.getAttribute("lastActivity") instanceof Long
                ? (Long) session.getAttribute("lastActivity")
                : null;

        long now = System.currentTimeMillis();
        if (lastActivity != null && now - lastActivity > SESSION_TIMEOUT_MILLIS) {
            session.invalidate();
            return reject(request, response);
        }

        session.setAttribute("lastActivity", now);
        return true;
    }

    private boolean reject(HttpServletRequest request, HttpServletResponse response) throws Exception {
        if (request.getRequestURI().startsWith("/admin/api/")) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
        } else {
            response.sendRedirect("/admin/login");
        }
        return false;
    }
}
