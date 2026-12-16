package com.civictrack.security;

import com.civictrack.document.AccountStatus;
import com.civictrack.document.User;
import com.civictrack.repository.UserRepository;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.net.URI;
import java.util.List;
import java.util.Set;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String SESSION_COOKIE_NAME = "civictrack_token";
    private static final Set<String> MUTATING_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String token = null;
        boolean viaCookie = false;

        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String candidate = header.substring(7).trim();
            if (!candidate.isEmpty()) {
                token = candidate;
            }
        }

        if (token == null && request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if (SESSION_COOKIE_NAME.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                    token = cookie.getValue().trim();
                    viaCookie = true;
                    break;
                }
            }
        }

        if (token != null) {
            if (viaCookie && MUTATING_METHODS.contains(request.getMethod().toUpperCase()) && !hasValidCsrfProtection(request)) {
                SecurityContextHolder.clearContext();
                filterChain.doFilter(request, response);
                return;
            }

            try {
                Claims claims = jwtService.parseClaims(token);
                String userId = claims.getSubject();
                User user = userRepository.findById(userId).orElse(null);
                if (user != null && user.getAccountStatus() == AccountStatus.ACTIVE) {
                    var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()));
                    var auth = new UsernamePasswordAuthenticationToken(user, null, authorities);
                    auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            } catch (Exception ignored) {
                SecurityContextHolder.clearContext();
            }
        }
        filterChain.doFilter(request, response);
    }

    private boolean hasValidCsrfProtection(HttpServletRequest request) {
        String requestedWith = request.getHeader("X-Requested-With");
        if ("XMLHttpRequest".equalsIgnoreCase(requestedWith)) {
            return true;
        }
        String origin = request.getHeader("Origin");
        String host = request.getHeader("X-Forwarded-Host");
        if (host == null || host.isBlank()) {
            host = request.getHeader("Host");
        }
        if (origin != null && !origin.isBlank() && host != null && !host.isBlank()) {
            try {
                URI uri = URI.create(origin);
                String originHost = uri.getPort() > 0 ? uri.getHost() + ":" + uri.getPort() : uri.getHost();
                return host.equalsIgnoreCase(originHost);
            } catch (Exception ignored) {
                return false;
            }
        }
        return false;
    }
}
