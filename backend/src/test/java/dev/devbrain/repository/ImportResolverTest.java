package dev.devbrain.repository;

import static org.assertj.core.api.Assertions.*;

import java.util.Set;
import org.junit.jupiter.api.Test;

class ImportResolverTest {
  @Test
  void onlyResolvesIndexedRelativeTargets() {
    var files =
        Set.of("src/view.tsx", "src/util.ts", "src/util.js", "src/pkg/index.ts", "outside.ts");
    assertThat(
            ImportResolver.resolve("src/view.tsx", "TypeScript", "./util.ts", "read", files)
                .state())
        .isEqualTo("confirmed");
    assertThat(
            ImportResolver.resolve("src/view.tsx", "TypeScript", "./util", "read", files).state())
        .isEqualTo("ambiguous");
    assertThat(
            ImportResolver.resolve("src/view.tsx", "TypeScript", "./pkg", "read", files).target())
        .isEqualTo("src/pkg/index.ts");
    assertThat(
            ImportResolver.resolve("src/view.tsx", "TypeScript", "../../outside.ts", "read", files)
                .target())
        .isNull();
  }

  @Test
  void keepsRelativePythonAndExternalNodeEvidence() {
    assertThat(
            ImportResolver.resolve(
                    "app/sub/view.py", "Python", "..", "model", Set.of("app/model.py"))
                .target())
        .isEqualTo("app/model.py");
    assertThat(
            ImportResolver.resolve("src/view.tsx", "JavaScript", "node:fs", "read", Set.of())
                .state())
        .isEqualTo("external");
    assertThat(
            ImportResolver.resolve(
                    "app/view.py", "Python", "framework", "x", Set.of("framework.py"))
                .state())
        .isEqualTo("unresolved");
  }
}
