package dev.devbrain.repository;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

final class AiRetrievalTest {
  @Test
  void providerOriginIsRestrictedToLocalHttp() {
    assertEquals(
        "http://127.0.0.1:11434", LocalOllama.loopback("http://localhost:11434").toString());
    assertEquals("https://[::1]:11434", LocalOllama.loopback("https://[::1]:11434").toString());
    for (String incompatible :
        List.of(
            "https://example.invalid",
            "file:///tmp/ollama",
            "http://127.0.0.1@elsewhere.invalid",
            "http://127.0.0.1/proxy",
            "http://127.0.0.1/?forward=true"))
      assertThrows(IllegalArgumentException.class, () -> LocalOllama.loopback(incompatible));
  }

  @Test
  void rejectsCloudAndEmbeddingOnlyModelsForCompletion() {
    var mapper = JsonMapper.builder().build();
    var localChat = mapper.readTree("{\"capabilities\":[\"completion\",\"vision\"]}");
    var embedding = mapper.readTree("{\"capabilities\":[\"embedding\"]}");
    var remote =
        mapper.readTree(
            """
            {"remote_model":"cloud-example","remote_host":"https://example.invalid",
             "capabilities":["completion","embedding"]}
            """);
    assertTrue(LocalOllama.supports(localChat, "completion"));
    assertFalse(LocalOllama.supports(embedding, "completion"));
    assertTrue(LocalOllama.supports(embedding, "embedding"));
    assertFalse(LocalOllama.supports(remote, "completion"));
    assertFalse(LocalOllama.supports(remote, "embedding"));
  }

  @Test
  void citationsOnlyResolveEvidenceThatWasActuallyRetrieved() {
    assertEquals(
        Set.of("1"),
        AiApi.citedEvidenceIds("The handler checks the session [E1] [E99].", Set.of("1", "2")));
  }

  @Test
  void uncitedAnswerDoesNotReceiveSyntheticCitations() {
    assertTrue(AiApi.citedEvidenceIds("The answer has no citation.", Set.of("1")).isEmpty());
  }

  @Test
  void cosineSimilarityHandlesNormalizedAndOrthogonalVectors() {
    assertEquals(1, EmbeddingIndex.cosine(List.of(0.6, 0.8), List.of(0.6, 0.8)), 1e-12);
    assertEquals(0, EmbeddingIndex.cosine(List.of(1.0, 0.0), List.of(0.0, 1.0)), 1e-12);
  }

  @Test
  void cosineSimilarityRemainsFiniteForExtremeFiniteValues() {
    assertEquals(
        1,
        EmbeddingIndex.cosine(
            List.of(Double.MAX_VALUE, Double.MAX_VALUE),
            List.of(Double.MAX_VALUE, Double.MAX_VALUE)),
        1e-12);
    assertEquals(
        -1,
        EmbeddingIndex.cosine(
            List.of(-Double.MAX_VALUE, -Double.MAX_VALUE),
            List.of(Double.MAX_VALUE, Double.MAX_VALUE)),
        1e-12);
    assertEquals(
        1,
        EmbeddingIndex.cosine(
            List.of(Double.MIN_VALUE, Double.MIN_VALUE),
            List.of(Double.MIN_VALUE, Double.MIN_VALUE)),
        1e-12);
  }

  @Test
  void cosineSimilarityTreatsZeroVectorsAsUnrelated() {
    assertEquals(0, EmbeddingIndex.cosine(List.of(0.0, 0.0), List.of(1.0, 0.0)), 0);
    assertEquals(0, EmbeddingIndex.cosine(List.of(0.0, 0.0), List.of(0.0, 0.0)), 0);
  }

  @Test
  void cosineRejectsMismatchedOrNonFiniteVectors() {
    assertThrows(
        IllegalArgumentException.class,
        () -> EmbeddingIndex.cosine(List.of(1.0), List.of(1.0, 0.0)));
    assertThrows(IllegalArgumentException.class, () -> EmbeddingIndex.cosine(List.of(), List.of()));
    assertThrows(
        IllegalArgumentException.class,
        () -> EmbeddingIndex.cosine(List.of(Double.NaN), List.of(1.0)));
  }
}
