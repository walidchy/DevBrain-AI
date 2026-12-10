package dev.devbrain.repository;

import java.io.IOException;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.*;
import tools.jackson.databind.node.*;

@Service
final class EmbeddingIndex {
  static final String MODEL = "qwen3-embedding:0.6b";
  static final int MAX_BATCH = 8;
  static final int MAX_CHUNKS_PER_RUN = 16;
  static final int MAX_SOURCE_BYTES_PER_RUN = 1_000_000;
  private static final String QUERY_INSTRUCTION =
      "Instruct: Retrieve source code passages that answer the user's software engineering question.\nQuery: ";
  private final Catalog catalog;
  private final ObjectMapper json;
  private final URI ollama;
  private final HttpClient http =
      HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();

  EmbeddingIndex(
      Catalog catalog,
      ObjectMapper json,
      @Value("${devbrain.ollama.url:http://127.0.0.1:11434}") String ollamaUrl) {
    this.catalog = catalog;
    this.json = json;
    this.ollama = URI.create(ollamaUrl.strip());
  }

  record Chunk(
      UUID fileId,
      String path,
      String language,
      String hash,
      int startLine,
      int endLine,
      String symbol,
      String source) {}

  record Hit(
      UUID fileId,
      String path,
      String language,
      String hash,
      int startLine,
      int endLine,
      double similarity,
      String preview) {}

  Map<String, Object> status(UUID repo) {
    int total =
        catalog.db.queryForObject(
            """
            SELECT count(*) FROM catalog.search_chunk s
            JOIN catalog.indexed_file f ON f.id=s.file_id
            WHERE f.repo_id=? AND f.hash=s.content_hash AND s.version=?
            """,
            Integer.class,
            repo,
            TextSearchIndex.VERSION);
    int indexed =
        catalog.db.queryForObject(
            """
            SELECT count(*) FROM catalog.ai_embedding e
            JOIN catalog.indexed_file f ON f.id=e.file_id
            JOIN catalog.search_chunk s
              ON s.file_id=e.file_id AND s.start_line=e.start_line
             AND s.end_line=e.end_line AND s.content_hash=e.content_hash
             AND s.version=?
            WHERE e.repo_id=? AND f.hash=e.content_hash AND e.model=?
            """,
            Integer.class,
            TextSearchIndex.VERSION,
            repo,
            MODEL);
    return Map.of(
        "model", MODEL,
        "dimensions", 1024,
        "totalChunks", total,
        "indexedChunks", indexed,
        "pendingChunks", Math.max(0, total - indexed));
  }

  Map<String, Object> index(UUID repo) throws Exception {
    List<JsonNode> pending =
        catalog.rows(
            """
            SELECT f.id AS file_id,f.path,f.language,f.hash,
                   s.start_line,s.end_line,
                   COALESCE((SELECT x.symbol->>'name'
                     FROM catalog.syntax_symbol x
                     WHERE x.file_id=f.id
                       AND CAST(x.symbol->>'start_line' AS integer)<=s.start_line
                       AND CAST(x.symbol->>'end_line' AS integer)>=s.end_line
                     ORDER BY CAST(x.symbol->>'end_line' AS integer)
                              - CAST(x.symbol->>'start_line' AS integer)
                     LIMIT 1),'') AS symbol
            FROM catalog.search_chunk s
            JOIN catalog.indexed_file f ON f.id=s.file_id
            LEFT JOIN catalog.ai_embedding e
              ON e.file_id=f.id AND e.start_line=s.start_line
             AND e.end_line=s.end_line AND e.model=? AND e.content_hash=f.hash
            WHERE f.repo_id=? AND f.hash=s.content_hash
              AND s.version=? AND e.file_id IS NULL
            ORDER BY f.path,s.start_line
            LIMIT ?
            """,
            MODEL,
            repo,
            TextSearchIndex.VERSION,
            MAX_CHUNKS_PER_RUN);
    if (pending.isEmpty()) return status(repo);

    String revision =
        catalog.db.queryForObject(
            "SELECT COALESCE((SELECT revision FROM catalog.git_metadata WHERE repo_id=?),'')",
            String.class,
            repo);
    Map<UUID, List<String>> sourceLines = new HashMap<>();
    Map<UUID, JsonNode> fileMetadata = new HashMap<>();
    int sourceBytes = 0;
    List<Chunk> chunks = new ArrayList<>();
    for (JsonNode row : pending) {
      UUID fileId = UUID.fromString(row.path("file_id").asText());
      List<String> lines = sourceLines.get(fileId);
      if (lines == null) {
        JsonNode file = catalog.one(
            "SELECT id,hash,path,language FROM catalog.indexed_file WHERE repo_id=? AND id=?",
            repo,
            fileId);
        String content = catalog.preview(repo, fileId);
        sourceBytes += content.length() * 2;
        if (sourceBytes > MAX_SOURCE_BYTES_PER_RUN && !chunks.isEmpty()) break;
        lines = content.lines().toList();
        sourceLines.put(fileId, lines);
        fileMetadata.put(fileId, file);
      }
      int start = row.path("start_line").asInt();
      int end = row.path("end_line").asInt();
      String text = span(lines, start, end);
      if (text.isBlank()) continue;
      if (text.length() > 8192) text = text.substring(0, 8192);
      chunks.add(
          new Chunk(
              fileId,
              row.path("path").asText(),
              row.path("language").asText(),
              row.path("hash").asText(),
              start,
              end,
              row.path("symbol").asText(""),
              text));
    }

    long indexedThisRun = 0;
    for (int offset = 0; offset < chunks.size(); offset += MAX_BATCH) {
      List<Chunk> batch =
          chunks.subList(offset, Math.min(chunks.size(), offset + MAX_BATCH));
      List<String> inputs = new ArrayList<>(batch.size());
      for (Chunk chunk : batch) {
        inputs.add(
            "Represent this source code chunk for retrieval.\n"
                + "Path: "
                + chunk.path()
                + "\nLanguage: "
                + chunk.language()
                + "\nSymbol: "
                + chunk.symbol()
                + "\nLines: "
                + chunk.startLine()
                + "-"
                + chunk.endLine()
                + "\n\n"
                + chunk.source());
      }
      List<List<Double>> vectors = embed(inputs);
      for (int i = 0; i < batch.size(); i++) {
        Chunk chunk = batch.get(i);
        JsonNode vector = json.valueToTree(vectors.get(i));
        catalog.db.update(
            """
            INSERT INTO catalog.ai_embedding(
              repo_id,file_id,path,language,symbol,content_hash,source_revision,
              start_line,end_line,model,dimensions,vector
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?::jsonb)
            ON CONFLICT(file_id,start_line,model) DO UPDATE SET
              repo_id=EXCLUDED.repo_id,path=EXCLUDED.path,language=EXCLUDED.language,
              symbol=EXCLUDED.symbol,content_hash=EXCLUDED.content_hash,
              source_revision=EXCLUDED.source_revision,end_line=EXCLUDED.end_line,
              dimensions=EXCLUDED.dimensions,vector=EXCLUDED.vector,
              created_at=clock_timestamp()
            """,
            repo,
            chunk.fileId(),
            chunk.path(),
            chunk.language(),
            chunk.symbol(),
            chunk.hash(),
            revision,
            chunk.startLine(),
            chunk.endLine(),
            MODEL,
            vectors.get(i).size(),
            vector.toString());
        indexedThisRun++;
      }
    }
    catalog.db.update(
        """
        DELETE FROM catalog.ai_embedding e
        USING catalog.indexed_file f
        WHERE f.id=e.file_id AND f.repo_id=? AND e.repo_id=?
          AND (f.hash<>e.content_hash OR NOT EXISTS(
            SELECT FROM catalog.search_chunk s
            WHERE s.file_id=e.file_id AND s.start_line=e.start_line
              AND s.end_line=e.end_line AND s.content_hash=e.content_hash
              AND s.version=?
          ))
        """,
        repo,
        repo,
        TextSearchIndex.VERSION);
    Map<String, Object> result = new LinkedHashMap<>(status(repo));
    result.put("indexedThisRun", indexedThisRun);
    return result;
  }

  List<Hit> search(UUID repo, String question, int limit) throws Exception {
    int indexed =
        catalog.db.queryForObject(
            """
            SELECT count(*) FROM catalog.ai_embedding e
            JOIN catalog.indexed_file f ON f.id=e.file_id
            JOIN catalog.search_chunk s
              ON s.file_id=e.file_id AND s.start_line=e.start_line
             AND s.end_line=e.end_line AND s.content_hash=e.content_hash
             AND s.version=?
            WHERE e.repo_id=? AND f.hash=e.content_hash AND e.model=?
            """,
            Integer.class,
            TextSearchIndex.VERSION,
            repo,
            MODEL);
    if (indexed == 0) return List.of();

    List<Double> query =
        embed(List.of(QUERY_INSTRUCTION + question.strip())).getFirst();
    List<JsonNode> rows =
        catalog.rows(
            """
            SELECT e.file_id,e.path,e.language,e.content_hash,e.start_line,e.end_line,
                   e.vector,s.terms
            FROM catalog.ai_embedding e
            JOIN catalog.indexed_file f ON f.id=e.file_id AND f.repo_id=e.repo_id
            JOIN catalog.search_chunk s
              ON s.file_id=e.file_id AND s.start_line=e.start_line
             AND s.content_hash=e.content_hash AND s.version=?
            WHERE e.repo_id=? AND f.hash=e.content_hash AND e.model=? AND e.dimensions=?
            """,
            TextSearchIndex.VERSION,
            repo,
            MODEL,
            query.size());
    List<Hit> hits = new ArrayList<>(rows.size());
    for (JsonNode row : rows) {
      JsonNode values = row.path("vector");
      if (!values.isArray() || values.size() != query.size())
        throw Catalog.problem(
            HttpStatus.CONFLICT, "The repository embedding index has incompatible dimensions.");
      List<Double> storedVector = new ArrayList<>(values.size());
      for (int i = 0; i < query.size(); i++) {
        double b = values.get(i).asDouble(Double.NaN);
        if (!Double.isFinite(b))
          throw Catalog.problem(HttpStatus.CONFLICT, "The repository contains an invalid vector.");
        storedVector.add(b);
      }
      double similarity = cosine(query, storedVector);
      hits.add(
          new Hit(
              UUID.fromString(row.path("file_id").asText()),
              row.path("path").asText(),
              row.path("language").asText(),
              row.path("content_hash").asText(),
              row.path("start_line").asInt(),
              row.path("end_line").asInt(),
              similarity,
              ""));
    }
    hits.sort(Comparator.comparingDouble(Hit::similarity).reversed());
    List<Hit> result = new ArrayList<>();
    for (Hit hit : hits.stream().limit(limit).toList()) {
      String source = catalog.preview(repo, hit.fileId());
      result.add(
          new Hit(
              hit.fileId(),
              hit.path(),
              hit.language(),
              hit.hash(),
              hit.startLine(),
              hit.endLine(),
              hit.similarity(),
              span(source.lines().toList(), hit.startLine(), hit.endLine())));
    }
    return result;
  }

  static double cosine(List<Double> left, List<Double> right) {
    if (left.size() != right.size() || left.isEmpty())
      throw new IllegalArgumentException("Vector dimensions must match and be non-empty.");
    double leftScale = 0, rightScale = 0;
    for (int i = 0; i < left.size(); i++) {
      double a = left.get(i), b = right.get(i);
      if (!Double.isFinite(a) || !Double.isFinite(b))
        throw new IllegalArgumentException("Vectors must contain finite values.");
      leftScale = Math.max(leftScale, Math.abs(a));
      rightScale = Math.max(rightScale, Math.abs(b));
    }
    if (leftScale == 0 || rightScale == 0) return 0;

    double dot = 0, leftNorm = 0, rightNorm = 0;
    for (int i = 0; i < left.size(); i++) {
      double a = left.get(i) / leftScale, b = right.get(i) / rightScale;
      dot += a * b;
      leftNorm = Math.hypot(leftNorm, a);
      rightNorm = Math.hypot(rightNorm, b);
    }
    return dot / (leftNorm * rightNorm);
  }

  private List<List<Double>> embed(List<String> inputs) throws Exception {
    if (inputs.isEmpty() || inputs.size() > MAX_BATCH)
      throw new IllegalArgumentException("Embedding batch size is outside the configured limit.");
    ObjectNode payload = json.createObjectNode();
    payload.put("model", MODEL);
    payload.set("input", json.valueToTree(inputs));
    HttpResponse<String> response =
        http.send(
            HttpRequest.newBuilder(ollama.resolve("/api/embed"))
                .timeout(Duration.ofSeconds(120))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload.toString()))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    if (response.statusCode() != 200)
      throw Catalog.problem(
          HttpStatus.BAD_GATEWAY,
          "The local embedding model did not return a successful response.");
    JsonNode root = json.readTree(response.body());
    JsonNode embeddings = root.path("embeddings");
    if (!embeddings.isArray() || embeddings.size() != inputs.size())
      throw Catalog.problem(
          HttpStatus.BAD_GATEWAY,
          "The local embedding model returned an invalid batch.");
    List<List<Double>> vectors = new ArrayList<>(embeddings.size());
    int dimensions = -1;
    for (JsonNode embedding : embeddings) {
      if (!embedding.isArray() || embedding.isEmpty())
        throw Catalog.problem(
            HttpStatus.BAD_GATEWAY,
            "The local embedding model returned an empty vector.");
      if (dimensions < 0) dimensions = embedding.size();
      if (embedding.size() != dimensions || dimensions > 4096)
        throw Catalog.problem(
            HttpStatus.BAD_GATEWAY,
            "The local embedding model returned inconsistent dimensions.");
      List<Double> vector = new ArrayList<>(dimensions);
      double norm = 0;
      for (JsonNode value : embedding) {
        double number = value.asDouble(Double.NaN);
        if (!Double.isFinite(number))
          throw Catalog.problem(
              HttpStatus.BAD_GATEWAY,
              "The local embedding model returned an invalid value.");
        vector.add(number);
        norm += number * number;
      }
      if (norm == 0)
        throw Catalog.problem(
            HttpStatus.BAD_GATEWAY,
            "The local embedding model returned a zero vector.");
      double scale = 1 / Math.sqrt(norm);
      for (int i = 0; i < vector.size(); i++) vector.set(i, vector.get(i) * scale);
      vectors.add(vector);
    }
    return vectors;
  }

  private static String span(List<String> lines, int start, int end) {
    int from = Math.max(0, start - 1);
    int to = Math.min(lines.size(), end);
    if (from >= to) return "";
    return String.join("\n", lines.subList(from, to));
  }
}
