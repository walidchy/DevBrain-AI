package dev.devbrain.repository;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
class LocalAccess extends OncePerRequestFilter {
  private final String token;

  LocalAccess(@Value("${DEVBRAIN_ACCESS_TOKEN:}") String token) {
    this.token = token;
  }

  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws IOException, ServletException {
    // Only the exact public probes bypass authentication; encoded paths cannot bypass a prefix
    // check.
    if (request.getRequestURI().startsWith("/actuator/")
        && !request.getRequestURI().matches(".*[%.;].*")) {
      chain.doFilter(request, response);
      return;
    }
    String bearer = request.getHeader("Authorization");
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    if (token.length() < 32
        || bearer == null
        || !MessageDigest.isEqual(
            ("Bearer " + token).getBytes(StandardCharsets.UTF_8),
            bearer.getBytes(StandardCharsets.UTF_8))) {
      response.setStatus(401);
      return;
    }
    chain.doFilter(request, response);
  }
}
