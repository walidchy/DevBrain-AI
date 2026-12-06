package dev.devbrain.repository;

import java.io.*;
import java.nio.charset.CharacterCodingException;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.Duration;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
final class RepositoryScanner {
  record FileEntry(
      UUID id,
      String path,
      String language,
      long size,
      int lines,
      String hash,
      String modified,
      List<Technology> evidence) {}

  record Result(
      Map<String, FileEntry> files,
      GitFacts git,
      int visited,
      Map<String, Boolean> structure,
      Set<Technology> markers) {}

  interface Progress {
    void update(int visited, int indexed);
  }

  static class Limit extends RuntimeException {
    Limit(String message) {
      super(message);
    }
  }

  private final int fileCount, fileBytes;
  private final long repositoryBytes;
  private final ObjectMapper mapper;

  RepositoryScanner(
      ObjectMapper mapper,
      @Value("${devbrain.scan.max-files:6000}") int count,
      @Value("${devbrain.scan.max-file-bytes:524288}") int size,
      @Value("${devbrain.scan.max-bytes:67108864}") long total) {
    this.mapper = mapper;
    fileCount = count;
    fileBytes = size;
    repositoryBytes = total;
    if (count < 1 || count > 20000 || size < 1 || size > 2097152 || total < 1 || total > 536870912)
      throw new IllegalArgumentException("Invalid scan limits.");
  }

  private class Walk {
    final Map<String, FileEntry> prior, files = new LinkedHashMap<>();
    final Progress progress;
    final Map<String, Boolean> structure = new HashMap<>();
    final Set<Technology> markers = new HashSet<>();
    int visited;
    long bytes;
    final long deadline = System.nanoTime() + Duration.ofMinutes(2).toNanos();

    Walk(Map<String, FileEntry> prior, Progress progress) {
      this.prior = prior;
      this.progress = progress;
    }

    void directory(SafeDirectory dir, String prefix, List<SourcePolicy.Rules> inherited, int depth)
        throws IOException {
      if (depth > 48) throw new Limit("Directory depth limit exceeded.");
      var rules = SourcePolicy.rules(dir, prefix, inherited);
      dir.entries(
          n -> {
            if (++visited > Math.max(1000, fileCount * 12) || System.nanoTime() > deadline)
              throw new Limit("Traversal budget exceeded.");
            if (visited % 32 == 0) progress.update(visited, files.size());
            if (SourcePolicy.denied(n)) return;
            try {
              SafeDirectory.name(n);
            } catch (IllegalArgumentException unsupported) {
              return;
            }
            BasicFileAttributes attrs;
            try {
              attrs = dir.stat(n);
            } catch (IOException unavailable) {
              return;
            }
            String path = prefix + n;
            if (SourcePolicy.ignored(rules, path, attrs.isDirectory())) return;
            if (attrs.isDirectory() && n.matches("(?i)tests?|__tests__|e2e"))
              structure.put("tests", true);
            if (attrs.isRegularFile()) {
              if (n.matches("(?i)readme(\\.md|\\.txt)?")) structure.put("readme", true);
              if (n.matches(
                      "(?i)(tsconfig|jsconfig)(\\..+)?\\.json|.+\\.config\\..+|.+\\.properties")
                  || path.contains("/config/")
                  || path.startsWith("config/")) structure.put("configuration", true);
              if (path.matches("\\.github/workflows/[^/]+\\.ya?ml")) {
                structure.put("ci", true);
                markers.add(new Technology("GitHub Actions", path, "Confirmed"));
              }
              if (n.equals(".gitlab-ci.yml")) structure.put("ci", true);
            }
            if (attrs.isDirectory()) {
              try (var child = dir.child(n)) {
                if (!child.exists(".git") && !child.exists("pyvenv.cfg")) directory(child, path + "/", rules, depth + 1);
              }
            } else if (attrs.isRegularFile()) file(dir, n, path, attrs);
          });
    }

    void file(SafeDirectory dir, String n, String path, BasicFileAttributes attrs)
        throws IOException {
      String language = SourcePolicy.language(n);
      if (language == null || attrs.size() > fileBytes) return;
      if ((bytes += attrs.size()) > repositoryBytes)
        throw new Limit("Repository byte budget exceeded.");
      byte[] data = dir.read(n, fileBytes);
      bytes += data.length - attrs.size();
      if (bytes > repositoryBytes) throw new Limit("Repository byte budget exceeded.");
      String hash = SourcePolicy.hash(data);
      var old = prior.get(path);
      String modified = attrs.lastModifiedTime().toInstant().toString();
      FileEntry entry;
      String content;
      try {
        content = SourcePolicy.decode(data);
      } catch (CharacterCodingException binary) {
        return;
      }
      if (SourcePolicy.sensitive(content)) return;
      if (old != null && old.hash.equals(hash))
        entry =
            new FileEntry(
                old.id, path, language, data.length, old.lines, hash, modified, old.evidence);
      else {
        entry =
            new FileEntry(
                old == null ? UUID.randomUUID() : old.id,
                path,
                language,
                data.length,
                (int) content.lines().count(),
                hash,
                modified,
                Technology.detect(path, language, content, mapper));
      }
      if (files.size() >= fileCount) throw new Limit("Indexed file count limit exceeded.");
      files.put(path, entry);
    }
  }

  Result scan(Path root, Map<String, FileEntry> prior, Progress progress) throws IOException {
    var walk = new Walk(prior, progress);
    try (var dir = SafeDirectory.open(root)) {
      var git = GitFacts.inspect(dir, true);
      walk.directory(dir, "", List.of(), 0);
      progress.update(walk.visited, walk.files.size());
      return new Result(walk.files, git, walk.visited, walk.structure, walk.markers);
    }
  }

  String preview(Path root, FileEntry file) throws IOException {
    try (var dir = SafeDirectory.open(root)) {
      return preview(dir, file.path.split("/"), 0, "", List.of(), file.hash);
    }
  }

  private String preview(
      SafeDirectory dir,
      String[] parts,
      int i,
      String prefix,
      List<SourcePolicy.Rules> inherited,
      String hash)
      throws IOException {
    String n = parts[i], path = prefix + n;
    boolean directory = i < parts.length - 1;
    var rules = SourcePolicy.rules(dir, prefix, inherited);
    if (SourcePolicy.denied(n) || SourcePolicy.ignored(rules, path, directory))
      throw new IOException("File excluded.");
    if (directory) {
      try (var child = dir.child(n)) {
        if (child.exists(".git") || child.exists("pyvenv.cfg")) throw new IOException("Excluded directory.");
        return preview(child, parts, i + 1, path + "/", rules, hash);
      }
    }
    byte[] data = dir.read(n, fileBytes);
    String text = SourcePolicy.decode(data);
    if (!SourcePolicy.hash(data).equals(hash) || SourcePolicy.sensitive(text))
      throw new IOException("Stale or excluded file.");
    return text;
  }
}
