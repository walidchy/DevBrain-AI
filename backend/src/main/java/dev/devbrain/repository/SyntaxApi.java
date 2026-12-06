package dev.devbrain.repository;

import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/v1/repositories/{repo}")
final class SyntaxApi {
  private final Catalog catalog;

  SyntaxApi(Catalog catalog) {
    this.catalog = catalog;
  }

  @GetMapping("/syntax")
  Map<String, Object> summary(@PathVariable UUID repo) {
    catalog.repository(repo);
    var metrics =
        catalog.one(
            """
            SELECT count(*) AS analyzed,
              coalesce(sum(jsonb_array_length(facts->'definitions')),0) AS symbols,
              coalesce(sum(jsonb_array_length(facts->'imports')),0) AS imports,
              (SELECT count(*) FROM catalog.syntax_symbol WHERE repo_id=? AND contract=? AND symbol->>'kind'='class') AS classes,
              (SELECT count(*) FROM catalog.syntax_symbol WHERE repo_id=? AND contract=? AND symbol->>'kind'='interface') AS interfaces,
              (SELECT count(*) FROM catalog.syntax_symbol WHERE repo_id=? AND contract=? AND symbol->>'kind' IN
                ('function','async_function','arrow','method','component')) AS functions,
              coalesce(array_agg(DISTINCT language),'{}') AS languages
              FROM catalog.current_syntax WHERE repo_id=? AND contract=?
            """,
            repo,
            SyntaxParser.VERSION,
            repo,
            SyntaxParser.VERSION,
            repo,
            SyntaxParser.VERSION,
            repo,
            SyntaxParser.VERSION);
    var runs =
        catalog.rows(
            """
            SELECT r.*,s.state,round(extract(epoch FROM coalesce(r.finished_at,s.finished_at,clock_timestamp())-r.started_at)*1000) AS duration_ms
            FROM catalog.syntax_run r JOIN catalog.scan s ON s.id=r.scan_id WHERE s.repo_id=? ORDER BY r.started_at DESC LIMIT 1
            """,
            repo);
    var outcomes =
        catalog.rows(
            """
            SELECT a.status,count(*) AS files FROM catalog.file_syntax a JOIN catalog.indexed_file f ON f.id=a.file_id
            WHERE f.repo_id=? AND f.hash=a.attempt_hash AND a.contract=? GROUP BY a.status ORDER BY a.status
            """,
            repo,
            SyntaxParser.VERSION);
    var last =
        catalog.one(
            """
            SELECT max(r.finished_at) AS finished_at FROM catalog.syntax_run r JOIN catalog.scan s ON s.id=r.scan_id
            WHERE s.repo_id=? AND s.state='Completed' AND r.failures=0
            """,
            repo);
    return Map.of("metrics", metrics, "runs", runs, "outcomes", outcomes, "last_success", last);
  }

  @GetMapping("/files/{file}/syntax")
  JsonNode file(@PathVariable UUID repo, @PathVariable UUID file) {
    return catalog.one(
        """
        SELECT f.hash,coalesce(a.status,'pending') AS status,c.facts FROM catalog.indexed_file f
        LEFT JOIN catalog.file_syntax a ON a.file_id=f.id AND a.attempt_hash=f.hash AND a.contract=?
        LEFT JOIN catalog.current_syntax c ON c.file_id=f.id AND c.contract=?
        WHERE f.repo_id=? AND f.id=? AND EXISTS (SELECT FROM catalog.repository WHERE id=? AND NOT archived)
        """,
        SyntaxParser.VERSION,
        SyntaxParser.VERSION,
        repo,
        file,
        repo);
  }

  @GetMapping("/symbols")
  List<JsonNode> find(@PathVariable UUID repo, @RequestParam(defaultValue = "") String q) {
    if (catalog.repository(repo).get("archived").asBoolean())
      throw Catalog.problem(HttpStatus.CONFLICT, "Restore this repository to explore symbols.");
    if (q.isBlank()) return List.of();
    if (q.length() > 120)
      throw Catalog.problem(HttpStatus.BAD_REQUEST, "Shorten your symbol query.");
    return catalog.rows(
        """
        SELECT file_id,path,hash,symbol_id,symbol->>'name' AS name,symbol->>'kind' AS kind,
        (symbol->>'start_line')::int AS start_line,(symbol->>'end_line')::int AS end_line
        FROM catalog.syntax_symbol WHERE repo_id=? AND contract=? AND position(lower(?) in lower(symbol->>'name'))>0
        ORDER BY path,symbol_id LIMIT 60
        """,
        repo,
        SyntaxParser.VERSION,
        q);
  }
}
