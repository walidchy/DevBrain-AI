package dev.devbrain.repository;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
class LocalAccess extends OncePerRequestFilter {
  private final WorkspaceSessions sessions;

  LocalAccess(WorkspaceSessions sessions) {
    this.sessions = sessions;
  }

  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws IOException, ServletException {
    // Only the exact public probes bypass authentication; encoded paths cannot bypass a prefix
    // check.
    if (java.util.Set.of(
            "/actuator/health", "/actuator/health/liveness", "/actuator/health/readiness")
        .contains(request.getRequestURI())) {
      chain.doFilter(request, response);
      return;
    }
    String bearer = WorkspaceSessions.bearer(request);
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    if (!sessions.owner(bearer) && !sessions.valid(bearer)) {
      response.setStatus(401);
      return;
    }
    chain.doFilter(request, response);
  }
}
