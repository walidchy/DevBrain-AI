package dev.devbrain.repository;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.*;

@Component
final class SyntaxParser {
  static final String VERSION = "syntax-1/py3.13-ts5.9.3";
  static final int INPUT = 65536, OUTPUT = 262144;

  record Attempt(String status, String facts) {
    static Attempt failure(String status) {
      return new Attempt(status, null);
    }
  }

  private final ObjectMapper json;
  private final Path home;
  private final String python, node;

  SyntaxParser(
      ObjectMapper json,
      @Value("${DEVBRAIN_ANALYZER_DIR:}") String dir,
      @Value("${DEVBRAIN_PYTHON:}") String python,
      @Value("${DEVBRAIN_NODE:}") String node) {
    this.json = json;
    home = dir.isBlank() ? null : Path.of(dir);
    this.python = python;
    this.node = node;
  }

  static String format(String path) {
    String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
    return switch (ext) {
      case "py", "tsx", "jsx" -> ext;
      case "ts", "cts", "mts" -> "ts";
      case "js", "cjs", "mjs" -> "js";
      default -> "";
    };
  }

  Attempt parse(RepositoryScanner.FileEntry file, String text) {
    byte[] raw = text.getBytes(StandardCharsets.UTF_8);
    if (raw.length > INPUT) return Attempt.failure("limit_exceeded");
    String format = format(file.path());
    boolean py = format.equals("py");
    String exe = py ? python : node;
    if (format.isEmpty() || home == null || !home.isAbsolute() || !Path.of(exe).isAbsolute())
      return Attempt.failure("unavailable");
    var command =
        py
            ? List.of(exe, "-I", "-S", "-B", home.resolve("python_symbols.py").toString())
            : List.of(
                exe,
                "--max-old-space-size=96",
                home.resolve("typescript_symbols.cjs").toString(),
                format);
    var builder =
        new ProcessBuilder(command)
            .directory(home.toFile())
            .redirectError(ProcessBuilder.Redirect.DISCARD);
    String systemRoot = System.getenv("SystemRoot");
    builder.environment().clear();
    if (systemRoot != null) builder.environment().put("SystemRoot", systemRoot);
    try (var io = Executors.newVirtualThreadPerTaskExecutor()) {
      Process child = builder.start();
      try {
        var write =
            io.submit(
                () -> {
                  try (var out = child.getOutputStream()) {
                    out.write(raw);
                  }
                  return null;
                });
        var read = io.submit(() -> child.getInputStream().readNBytes(OUTPUT + 1));
        if (!child.waitFor(6, TimeUnit.SECONDS)) return Attempt.failure("timeout");
        write.get(1, TimeUnit.SECONDS);
        byte[] data = read.get(1, TimeUnit.SECONDS);
        if (data.length > OUTPUT) return Attempt.failure("limit_exceeded");
        JsonNode facts = json.readTree(data);
        String status = facts.path("status").asString("");
        if (child.exitValue() == 1
            && Set.of("syntax_error", "limit_exceeded", "invalid_encoding").contains(status))
          return Attempt.failure(status);
        if (child.exitValue() != 0
            || !status.equals("ok")
            || !file.hash().equals(facts.path("sha256").asString(""))
            || !valid(facts, file.lines(), py)) return Attempt.failure("invalid_result");
        return new Attempt("ok", json.writeValueAsString(facts));
      } finally {
        if (child.isAlive()) child.destroyForcibly().waitFor();
      }
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      return Attempt.failure("interrupted");
    } catch (IOException | ExecutionException | TimeoutException | RuntimeException e) {
      return Attempt.failure("unavailable");
    }
  }

  private static boolean string(JsonNode n, int max) {
    return n != null && n.isString() && n.asString().length() <= max && n.asString().indexOf(0) < 0;
  }

  private static boolean optional(JsonNode n) {
    return n == null || n.isNull() || string(n, 1024);
  }

  private static boolean valid(JsonNode facts, int lines, boolean py) {
    if (!string(facts.get("parser"), 64)) return false;
    String parser = facts.get("parser").asString();
    if (py ? !parser.startsWith("cpython-ast/3.13.") : !parser.equals("typescript/5.9.3"))
      return false;
    for (String group : List.of("definitions", "imports", "exports")) {
      var items = facts.path(group);
      if (!items.isArray() || items.size() > 2048) return false;
      int index = 0;
      for (var item : items) {
        var start = item.path("start_line");
        var end = item.path("end_line");
        if (!string(item.get("name"), 1024)
            || !start.isIntegralNumber()
            || !end.isIntegralNumber()
            || start.asInt() < 1
            || end.asInt() < start.asInt()
            || end.asInt() > lines) return false;
        if (group.equals("definitions")) {
          var parent = item.path("parent");
          if (!(parent.isNull()
                  || parent.isIntegralNumber() && parent.asInt() >= 0 && parent.asInt() < index)
              || !Set.of(
                      "class",
                      "function",
                      "async_function",
                      "method",
                      "interface",
                      "type",
                      "component",
                      "arrow")
                  .contains(item.path("kind").asString(""))
              || !optional(item.get("returns"))
              || !item.path("parameters").isArray()
              || !item.path("decorators").isArray()) return false;
          for (var p : item.path("parameters"))
            if (!string(p.get("name"), 256) || !optional(p.get("annotation"))) return false;
          for (var d : item.path("decorators")) if (!string(d, 256)) return false;
        } else if (!optional(item.get("module")) || !optional(item.get("alias"))) return false;
        index++;
      }
    }
    return true;
  }
}
