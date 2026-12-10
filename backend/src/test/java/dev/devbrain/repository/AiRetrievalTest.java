package dev.devbrain.repository;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

final class AiRetrievalTest {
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
    assertThrows(
        IllegalArgumentException.class,
        () -> EmbeddingIndex.cosine(List.of(), List.of()));
    assertThrows(
        IllegalArgumentException.class,
        () -> EmbeddingIndex.cosine(List.of(Double.NaN), List.of(1.0)));
  }
}
