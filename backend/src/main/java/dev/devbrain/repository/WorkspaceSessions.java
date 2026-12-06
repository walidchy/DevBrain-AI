package dev.devbrain.repository;

import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.*;

@Service
final class WorkspaceSessions {
  static final long LIFETIME_SECONDS = 8 * 60 * 60;
  private final String owner;
  private final SecureRandom random = new SecureRandom();
  private final Map<String, Instant> sessions = new HashMap<>();

  WorkspaceSessions(@Value("${DEVBRAIN_ACCESS_TOKEN:}") String owner) {
    this.owner = owner;
  }

  boolean owner(String token) {
    return owner.length() >= 32
        && token != null
        && MessageDigest.isEqual(
            owner.getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8));
  }

  synchronized boolean valid(String token) {
    Instant expiry = sessions.get(token);
    return expiry != null && expiry.isAfter(Instant.now());
  }

  synchronized String issue() {
    sessions.values().removeIf(expiry -> !expiry.isAfter(Instant.now()));
    if (sessions.size() >= 32)
      throw Catalog.problem(
          HttpStatus.TOO_MANY_REQUESTS,
          "Too many sessions. Lock another browser or restart DevBrain.");
    byte[] bytes = new byte[32];
    random.nextBytes(bytes);
    String session = HexFormat.of().formatHex(bytes);
    sessions.put(session, Instant.now().plusSeconds(LIFETIME_SECONDS));
    return session;
  }

  synchronized void revoke(String token) {
    sessions.remove(token);
  }

  static String bearer(HttpServletRequest request) {
    String header = request.getHeader("Authorization");
    return header != null && header.startsWith("Bearer ") ? header.substring(7) : null;
  }
}

@RestController
@RequestMapping("/api/v1/session")
final class WorkspaceSessionApi {
  private final WorkspaceSessions sessions;

  WorkspaceSessionApi(WorkspaceSessions sessions) {
    this.sessions = sessions;
  }

  @PostMapping
  Map<String, Object> mint(HttpServletRequest request) {
    if (!sessions.owner(WorkspaceSessions.bearer(request)))
      throw Catalog.problem(HttpStatus.UNAUTHORIZED, "Launcher sign-in required.");
    return Map.of("session", sessions.issue(), "expires_in", WorkspaceSessions.LIFETIME_SECONDS);
  }

  @DeleteMapping
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void revoke(HttpServletRequest request) {
    sessions.revoke(WorkspaceSessions.bearer(request));
  }
}
