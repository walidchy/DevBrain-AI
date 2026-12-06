package dev.devbrain.repository;

import java.io.*;
import java.nio.*;
import java.nio.charset.*;
import java.security.*;
import java.util.*;
import java.util.regex.*;
import org.eclipse.jgit.ignore.IgnoreNode;

final class SourcePolicy {
  static final int POLICY_LIMIT = 128 * 1024;
  private static final Set<String> DENY =
      Set.of(
          ".git",
          ".env",
          ".ssh",
          ".aws",
          ".azure",
          ".gnupg",
          "node_modules",
          "vendor",
          ".runtime",
          ".local",
          ".cache",
          ".venv",
          "venv",
          "env",
          "virtualenv",
          "__pycache__",
          ".next",
          "target",
          "dist",
          "build",
          "out",
          "bin",
          "obj",
          "coverage",
          "storage",
          "bootstrap/cache",
          "datasets",
          "dataset",
          "data",
          "models-trained",
          "artifacts",
          "tmp",
          "temp",
          "logs",
          ".idea",
          ".vscode",
          ".gradle",
          ".terraform",
          ".mypy_cache",
          ".pytest_cache",
          ".ruff_cache",
          "public-build",
          "test-results",
          "playwright-report",
          "secrets",
          "credentials",
          "uploads",
          "backups");
  static final Map<String, String> LANG =
      Map.ofEntries(
          Map.entry("ts", "TypeScript"),
          Map.entry("tsx", "TypeScript"),
          Map.entry("mts", "TypeScript"),
          Map.entry("js", "JavaScript"),
          Map.entry("jsx", "JavaScript"),
          Map.entry("mjs", "JavaScript"),
          Map.entry("cjs", "JavaScript"),
          Map.entry("vue", "Vue"),
          Map.entry("php", "PHP"),
          Map.entry("py", "Python"),
          Map.entry("java", "Java"),
          Map.entry("css", "CSS"),
          Map.entry("scss", "SCSS"),
          Map.entry("html", "HTML"),
          Map.entry("sql", "SQL"),
          Map.entry("sh", "Shell"),
          Map.entry("ps1", "PowerShell"),
          Map.entry("bat", "Batch"),
          Map.entry("go", "Go"),
          Map.entry("rs", "Rust"),
          Map.entry("c", "C"),
          Map.entry("cpp", "C++"),
          Map.entry("kt", "Kotlin"),
          Map.entry("cs", "C#"),
          Map.entry("rb", "Ruby"),
          Map.entry("xml", "XML"),
          Map.entry("json", "JSON"),
          Map.entry("yaml", "YAML"),
          Map.entry("yml", "YAML"),
          Map.entry("md", "Markdown"),
          Map.entry("toml", "TOML"),
          Map.entry("properties", "Properties"),
          Map.entry("txt", "Text"),
          Map.entry("gradle", "Gradle"));
  private static final Pattern SENSITIVE =
      Pattern.compile(
          "(?im)-----BEGIN [A-Z ]*PRIVATE"
              + " KEY-----|(?:AKIA|ASIA)[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{18,}|://[^\\s/:]+:[^\\s/@]+@|(?:password|passwd|secret|api[_-]?key|access[_-]?token|private[_-]?key)[\\w.-]*[\"']?\\s*[:=]\\s*[\"']?(?!\\$|\\{|<)(?:[a-zA-Z0-9+/_.!-]{5,})");

  static boolean sensitive(String text) {
    return SENSITIVE.matcher(text).find();
  }

  static boolean denied(String name) {
    String n = name.toLowerCase(Locale.ROOT);
    return DENY.contains(n)
        || n.contains(".env")
        || n.contains("credential")
        || n.equals("auth.json") || n.equals("kubeconfig") || n.equals("settings-security.xml")
        || n.matches(".*\\.(pem|key|p12|pfx|joblib|pkl|sqlite|db)\\..*")
        || n.contains("secret")
        || n.contains("private_key")
        || n.contains("private-key")
        || n.startsWith("id_rsa")
        || n.startsWith("id_ed25519")
        || n.startsWith("service-account")
        || n.endsWith("lock.json")
        || n.endsWith(".lock")
        || n.endsWith(".min.js")
        || n.endsWith(".min.css")
        || n.startsWith(".") && !Set.of(".github", ".gitlab-ci.yml").contains(n);
  }

  static String language(String name) {
    String n = name.toLowerCase(Locale.ROOT);
    if (n.equals("dockerfile") || n.startsWith("dockerfile.")) return "Dockerfile";
    return LANG.get(n.substring(n.lastIndexOf('.') + 1));
  }

  static String decode(byte[] bytes) throws CharacterCodingException {
    String value = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes)).toString();
    if (value.chars().anyMatch(c -> c < 32 && c != 9 && c != 10 && c != 13))
      throw new CharacterCodingException();
    return value;
  }

  static String hash(byte[] bytes) {
    try {
      return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
    } catch (NoSuchAlgorithmException e) {
      throw new AssertionError(e);
    }
  }

  record Rules(String prefix, IgnoreNode node) {}

  static List<Rules> rules(SafeDirectory dir, String prefix, List<Rules> inherited)
      throws IOException {
    if (!dir.exists(".gitignore")) return inherited;
    var node = new IgnoreNode();
    byte[] data = dir.read(".gitignore", POLICY_LIMIT);
    String rulesText = decode(data);
    if (rulesText.lines().limit(2049).count()>2048 || rulesText.lines().anyMatch(line->line.length()>1024))
      throw new IOException("Ignore rules exceed the policy budget.");
    node.parse(new ByteArrayInputStream(data));
    var rules = new ArrayList<>(inherited);
    rules.add(new Rules(prefix, node));
    return rules;
  }

  static boolean ignored(List<Rules> rules, String path, boolean directory) {
    for (Rules rule : rules.reversed()) {
      Boolean match = rule.node.checkIgnored(path.substring(rule.prefix.length()), directory);
      if (match != null) return match;
    }
    return false;
  }
}
