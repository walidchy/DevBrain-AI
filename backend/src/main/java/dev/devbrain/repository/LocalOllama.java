package dev.devbrain.repository;

import java.io.IOException;
import java.net.ProxySelector;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.*;

@Component
final class LocalOllama {
  private final URI base;
  private final ObjectMapper json;
  final HttpClient http =
      HttpClient.newBuilder()
          .connectTimeout(Duration.ofSeconds(2))
          .followRedirects(HttpClient.Redirect.NEVER)
          .proxy(ProxySelector.of(null))
          .build();

  LocalOllama(
      ObjectMapper json, @Value("${devbrain.ollama.url:http://127.0.0.1:11434}") String url) {
    this.json = json;
    this.base = loopback(url);
  }

  static URI loopback(String value) {
    URI uri = URI.create(value.strip());
    String host = uri.getHost();
    if (!("http".equals(uri.getScheme()) || "https".equals(uri.getScheme()))
        || !("127.0.0.1".equals(host) || "[::1]".equals(host) || "localhost".equals(host))
        || uri.getRawUserInfo() != null
        || uri.getRawQuery() != null
        || uri.getRawFragment() != null
        || !(uri.getRawPath().isEmpty() || "/".equals(uri.getRawPath())))
      throw new IllegalArgumentException("Configure Ollama with a loopback origin.");
    return "localhost".equals(host)
        ? URI.create(
            uri.getScheme() + "://127.0.0.1" + (uri.getPort() < 0 ? "" : ":" + uri.getPort()))
        : uri;
  }

  URI endpoint(String path) {
    return base.resolve(path);
  }

  static boolean isLocal(JsonNode model) {
    return model.path("remote_host").asString("").isBlank()
        && model.path("remote_model").asString("").isBlank();
  }

  static boolean supports(JsonNode details, String capability) {
    if (!isLocal(details)) return false;
    for (JsonNode item : details.path("capabilities"))
      if (capability.equals(item.asString())) return true;
    return false;
  }

  boolean supports(String model, String capability) throws IOException, InterruptedException {
    String key = model.toLowerCase(Locale.ROOT);
    if (key.isBlank() || key.length() > 128 || key.endsWith(":cloud") || key.endsWith("-cloud"))
      return false;
    String request = json.createObjectNode().put("model", model).toString();
    HttpResponse<String> response =
        http.send(
            HttpRequest.newBuilder(endpoint("/api/show"))
                .timeout(Duration.ofSeconds(1))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(request))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    return response.statusCode() == 200 && supports(json.readTree(response.body()), capability);
  }
}
