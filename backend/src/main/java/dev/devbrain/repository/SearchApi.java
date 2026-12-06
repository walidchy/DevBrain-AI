package dev.devbrain.repository;

import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/v1/repositories/{repo}/search")
final class SearchApi {
  private final Catalog catalog;

  SearchApi(Catalog catalog) {
    this.catalog = catalog;
  }

  @GetMapping
  List<JsonNode> find(
      @PathVariable UUID repo,
      @RequestParam String q,
      @RequestParam(defaultValue = "") String language,
      @RequestParam(defaultValue = "") String path) {
    if (catalog.repository(repo).get("archived").asBoolean())
      throw Catalog.problem(HttpStatus.CONFLICT, "Restore this repository to search.");
    if (q.length() > 180 || language.length() > 40 || path.length() > 120)
      throw Catalog.problem(HttpStatus.BAD_REQUEST, "Shorten your search query or filters.");
    if (q.isBlank()) return List.of();
    return catalog.rows(
        """
        WITH query AS (SELECT plainto_tsquery('english',?) AS tokens)
        SELECT f.id AS file_id,f.path,f.language,f.hash,s.start_line,s.end_line,ts_rank_cd(s.terms,query.tokens) AS rank
        FROM catalog.search_chunk s JOIN catalog.indexed_file f ON f.id=s.file_id CROSS JOIN query
        WHERE f.repo_id=? AND f.hash=s.content_hash AND s.version=? AND s.terms @@ query.tokens
          AND (?='' OR f.language=?) AND (?='' OR position(lower(?) in lower(f.path))>0)
        ORDER BY rank DESC,f.path,s.start_line LIMIT 40
        """,
        TextSearchIndex.words(q),
        repo,
        TextSearchIndex.VERSION,
        language,
        language,
        path,
        path);
  }
}
