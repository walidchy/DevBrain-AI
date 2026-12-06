package dev.devbrain.repository;

import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/v1/repositories/{repo}/dependencies")
final class DependencyApi {
  private final Catalog catalog;

  DependencyApi(Catalog catalog) {
    this.catalog = catalog;
  }

  record Edge(
      UUID file_id,
      String path,
      String module,
      String name,
      int start_line,
      int end_line,
      String hash,
      String state,
      String target) {}

  @GetMapping("/{file}")
  Map<String, Object> detail(@PathVariable UUID repo, @PathVariable UUID file) {
    if (catalog.repository(repo).get("archived").asBoolean())
      throw Catalog.problem(
          HttpStatus.CONFLICT, "Restore this repository to inspect dependencies.");
    var entry =
        catalog.one(
            "SELECT path,hash,language FROM catalog.indexed_file WHERE id=? AND repo_id=?",
            file,
            repo);
    var paths =
        new HashSet<>(
            catalog.db.queryForList(
                "SELECT path FROM catalog.indexed_file WHERE repo_id=?", String.class, repo));
    String selected = entry.get("path").asString();
    var declarations =
        catalog.rows(
            """
            SELECT c.file_id,c.path,c.hash,c.language,binding
            FROM catalog.current_syntax c CROSS JOIN LATERAL
            jsonb_array_elements((c.facts->'imports')||(c.facts->'exports')) AS binding
            WHERE c.repo_id=? AND c.contract=? AND (c.file_id=? OR binding->>'module' LIKE '.%')
            ORDER BY c.path,(binding->>'start_line')::int
            LIMIT 25001
            """,
            repo, SyntaxParser.VERSION, file);
    var outgoing = new ArrayList<Edge>();
    var incoming = new ArrayList<Edge>();
    for (var row : declarations.stream().limit(25000).toList()) {
      String source = row.get("path").asString();
      JsonNode b = row.get("binding");
      String mod = b.path("module").asString(null), name = b.get("name").asString();
      if (mod == null && !row.get("language").asString().equals("Python")) continue;
      var target = ImportResolver.resolve(source, row.get("language").asString(), mod, name, paths);
      boolean from = source.equals(selected);
      if (!from && !selected.equals(target.target())) continue;
      var edge =
          new Edge(
              UUID.fromString(row.get("file_id").asString()),
              source,
              mod,
              name,
              b.get("start_line").asInt(),
              b.get("end_line").asInt(),
              row.get("hash").asString(),
              target.state(),
              target.target());
      (from ? outgoing : incoming).add(edge);
    }
    return Map.of(
        "outgoing",
        outgoing.stream().limit(100).toList(),
        "incoming",
        incoming.stream().limit(100).toList(),
        "truncated",
        declarations.size() > 25000 || incoming.size() > 100 || outgoing.size() > 100);
  }
}
