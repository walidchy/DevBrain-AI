package dev.devbrain.repository;

import static org.assertj.core.api.Assertions.*;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.json.JsonMapper;

class ScannerTest {
  @TempDir Path temp;
  Path root;
  final RepositoryScanner scanner =
      new RepositoryScanner(JsonMapper.builder().build(), 100, 4096, 32000);

  @BeforeEach
  void fixture() throws IOException {
    root = Files.createDirectory(temp.resolve("fixture"));
    Files.createDirectories(root.resolve(".git/objects"));
    write(".git/HEAD", "ref: refs/heads/main\n");
  }

  void write(String name, String text) throws IOException {
    Path file = root.resolve(name);
    Files.createDirectories(file.getParent());
    Files.writeString(file, text);
  }

  RepositoryScanner.Result scan() throws IOException {
    return scanner.scan(root, Map.of(), (v, i) -> {});
  }

  @Test
  void detectsLanguagesFrameworksAndSafeGitMetadata() throws Exception {
    write(
        ".git/config",
        "[remote \"origin\"]\n"
            + " url = https://user:password@example.org/owner/project.git?token=hidden\n");
    write(
        "web/package.json",
        "{\"dependencies\":{\"next\":\"1\",\"react\":\"1\",\"vue\":\"1\",\"express\":\"1\"}}");
    write("service/requirements.txt", "fastapi>=0.1\nFlask\n");
    write("backend/composer.json", "{\"require\":{\"laravel/framework\":\"1\"}}");
    write(
        "pom.xml",
        "<project><parent><groupId>org.springframework.boot</groupId></parent></project>");
    write("app.ts", "const a = 1;\n");
    write("api.py", "pass\n");
    write("compose.yaml", "services:\n  db:\n    image: postgres:18\n");
    write(".github/workflows/check.yml", "name: CI\n");
    var result = scan();
    assertThat(result.git().branch()).isEqualTo("main");
    assertThat(result.git().remote()).isEqualTo("example.org/owner/project.git");
    assertThat(
            result.files().values().stream()
                .flatMap(f -> f.evidence().stream())
                .map(Technology::name))
        .contains(
            "React",
            "Next.js",
            "Vue.js",
            "Express.js",
            "Laravel",
            "FastAPI",
            "Flask",
            "Spring Boot",
            "PostgreSQL",
            "Docker",
            "GitHub Actions",
            "TypeScript",
            "Python");
  }

  @Test
  void nestedIgnoresNegationAndSensitiveContent() throws Exception {
    write(".gitignore", "*.txt\n!keep.txt\n");
    write("src/.gitignore", "ignored.py\n");
    for (String path :
        List.of(
            "src/ignored.py",
            "discard.txt",
            ".env.local",
            "private.pem",
            "node_modules/x.ts",
            ".runtime/app.py",
            "datasets/rows.json",
            "models/data.joblib",
            "app.sqlite",
            "target/Foo.java",
            "account.credentials.json",
            "build/run.js")) write(path, "dummy");
    write("src/config.py", "API_KEY = \"syntheticSecretValue\"\n");
    write("binary.ts", "\u0000");
    write("keep.txt", "public\n");
    write("huge.py", "a".repeat(5000));
    assertThat(scan().files().keySet()).containsExactly("keep.txt");
  }

  @Test
  void hashesContentAndReusesEvidenceEvenWhenTimestampIsMisleading() throws Exception {
    write("main.ts", "let a = 1;\n");
    write("readme.md", "hello");
    var before = scan();
    var file = before.files().get("main.ts");
    assertThat(file.hash()).hasSize(64);
    assertThat(file.lines()).isOne();
    var stamp = Files.getLastModifiedTime(root.resolve("main.ts"));
    write("main.ts", "let a = 2;\n");
    Files.setLastModifiedTime(root.resolve("main.ts"), stamp);
    var after = scanner.scan(root, before.files(), (v, i) -> {});
    assertThat(after.files().get("main.ts").hash()).isNotEqualTo(file.hash());
    assertThat(after.files().get("readme.md").evidence())
        .isSameAs(before.files().get("readme.md").evidence());
    assertThatThrownBy(() -> scanner.preview(root, file)).isInstanceOf(IOException.class);
  }

  @Test
  void previewRechecksRulesAndOriginalBytes() throws Exception {
    write("view.ts", "export const value = 7;\n");
    var file = scan().files().get("view.ts");
    assertThat(scanner.preview(root, file)).isEqualTo(Files.readString(root.resolve("view.ts")));
    write(".gitignore", "view.ts\n");
    assertThatThrownBy(() -> scanner.preview(root, file)).isInstanceOf(IOException.class);
  }

  @Test
  void rejectsTraversalAndInvalidRoot() throws Exception {
    assertThatThrownBy(() -> SafeDirectory.location(root + "/../fixture"))
        .isInstanceOf(IllegalArgumentException.class);
    assertThatThrownBy(() -> SafeDirectory.location("relative"))
        .isInstanceOf(IllegalArgumentException.class);
    assertThatThrownBy(() -> SafeDirectory.name("../outside"))
        .isInstanceOf(IllegalArgumentException.class);
    Files.delete(root.resolve(".git/HEAD"));
    assertThatThrownBy(this::scan).isInstanceOf(IOException.class);
  }

  @Test
  void directoryLinkCannotEscapeDuringScanOrPreview() throws Exception {
    Path outside = Files.createDirectory(temp.resolve("outside"));
    Files.writeString(outside.resolve("index.ts"), "external");
    write("linked/index.ts", "safe");
    var indexed = scan().files().get("linked/index.ts");
    Files.delete(root.resolve("linked/index.ts"));
    Files.delete(root.resolve("linked"));
    Path link = root.resolve("linked");
    if (SafeDirectory.WINDOWS) {
      // Only disposable, JUnit-generated paths are used for the junction fixture.
      var process =
          new ProcessBuilder(
                  "cmd.exe", "/d", "/c", "mklink", "/J", link.toString(), outside.toString())
              .start();
      assertThat(process.waitFor()).isZero();
    } else Files.createSymbolicLink(link, outside);
    try {
      assertThat(scan().files()).isEmpty();
      assertThatThrownBy(() -> scanner.preview(root, indexed)).isInstanceOf(IOException.class);
    } finally {
      Files.delete(link);
    }
  }

  @Test
  void countAndByteBudgetsFailWithoutReturningPartialIndex() throws Exception {
    write("a.py", "pass");
    write("b.py", "pass");
    for (var bounded :
        List.of(
            new RepositoryScanner(JsonMapper.builder().build(), 1, 100, 100),
            new RepositoryScanner(JsonMapper.builder().build(), 10, 100, 6)))
      assertThatThrownBy(() -> bounded.scan(root, Map.of(), (v, i) -> {}))
          .isInstanceOf(RepositoryScanner.Limit.class);
  }
}
