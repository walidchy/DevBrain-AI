package dev.devbrain.repository;

import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/v1/repositories")
class RepositoryApi {
  private final Catalog catalog;

  RepositoryApi(Catalog catalog) {
    this.catalog = catalog;
  }

  record Registration(String path, String name, String description) {}

  record Archive(boolean archived) {}

  @GetMapping
  List<JsonNode> list() {
    return catalog.rows(Catalog.REPOSITORIES + " ORDER BY r.imported_at DESC");
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  JsonNode register(@RequestBody Registration input) {
    return catalog.register(input.path, input.name, input.description);
  }

  @GetMapping("/{id}")
  JsonNode detail(@PathVariable UUID id) {
    return catalog.repository(id);
  }

  @PatchMapping("/{id}")
  JsonNode archive(@PathVariable UUID id, @RequestBody Archive change) {
    catalog.change(id, change.archived);
    return catalog.repository(id);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void remove(@PathVariable UUID id) {
    catalog.change(id, null);
  }

  @PostMapping("/{id}/scans")
  @ResponseStatus(HttpStatus.ACCEPTED)
  JsonNode scan(@PathVariable UUID id) {
    return catalog.enqueue(id);
  }

  @GetMapping("/{id}/scans")
  List<JsonNode> scans(@PathVariable UUID id) {
    catalog.repository(id);
    return catalog.rows(
        "SELECT * FROM catalog.scan WHERE repo_id=? ORDER BY started_at DESC LIMIT 30", id);
  }

  @GetMapping("/{id}/scans/{scan}")
  JsonNode status(@PathVariable UUID id, @PathVariable UUID scan) {
    return catalog.one("SELECT * FROM catalog.scan WHERE repo_id=? AND id=?", id, scan);
  }

  @DeleteMapping("/{id}/scans/{scan}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void cancel(@PathVariable UUID id, @PathVariable UUID scan) {
    if (catalog.db.update(
            "UPDATE catalog.scan SET state='Cancelled',finished_at=now() WHERE repo_id=? AND id=?"
                + " AND state IN ('Scanning','Pending')",
            id,
            scan)
        == 0) throw Catalog.problem(HttpStatus.CONFLICT, "Scan is no longer active.");
  }

  @GetMapping("/{id}/statistics")
  JsonNode statistics(@PathVariable UUID id) {
    return catalog.one(
        "SELECT files,lines,bytes,languages,structure,source_lines FROM catalog.statistics WHERE"
            + " repo_id=?",
        id);
  }

  @GetMapping("/{id}/technologies")
  List<JsonNode> technologies(@PathVariable UUID id) {
    catalog.repository(id);
    return catalog.rows(
        "SELECT name,evidence,confidence FROM catalog.technology WHERE repo_id=? ORDER BY"
            + " name,evidence",
        id);
  }

  @GetMapping("/{id}/git")
  JsonNode git(@PathVariable UUID id) {
    return catalog.one(
        "SELECT branch,revision,remote,history FROM catalog.git_metadata WHERE repo_id=?", id);
  }

  private static final String FILES =
      "SELECT id,path,language,size,lines,hash,modified_at FROM catalog.indexed_file WHERE"
          + " repo_id=?";

  @GetMapping("/{id}/tree")
  List<JsonNode> tree(@PathVariable UUID id) {
    catalog.repository(id);
    return catalog.rows(FILES + " ORDER BY path", id);
  }

  @GetMapping("/{id}/files/{file}")
  JsonNode file(@PathVariable UUID id, @PathVariable UUID file) {
    return catalog.one(FILES + " AND id=?", id, file);
  }

  @GetMapping("/{id}/files/{file}/content")
  Map<String, String> content(@PathVariable UUID id, @PathVariable UUID file) {
    String text = catalog.preview(id, file);
    return Map.of(
        "content",
        text,
        "hash",
        SourcePolicy.hash(text.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
  }

  @ExceptionHandler(ResponseStatusException.class)
  ResponseEntity<?> problem(ResponseStatusException ex) {
    return ResponseEntity.status(ex.getStatusCode()).body(Map.of("error", ex.getReason()));
  }

  @ExceptionHandler(IllegalArgumentException.class)
  ResponseEntity<?> invalid() {
    return ResponseEntity.badRequest()
        .body(Map.of("error", "Invalid repository path or identifier."));
  }
}
