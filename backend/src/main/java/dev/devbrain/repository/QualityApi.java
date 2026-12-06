package dev.devbrain.repository;

import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/v1/repositories/{repo}/quality")
final class QualityApi {
  private final Catalog catalog;

  QualityApi(Catalog catalog) {
    this.catalog = catalog;
  }

  @GetMapping
  List<JsonNode> findings(@PathVariable UUID repo) {
    if (catalog.repository(repo).get("archived").asBoolean())
      throw Catalog.problem(
          HttpStatus.CONFLICT, "Restore this repository to review quality evidence.");
    return catalog.rows(
        """
        WITH definitions AS (
          SELECT file_id,path,hash,symbol->>'name' AS name,(symbol->>'start_line')::int AS start_line,
            (symbol->>'end_line')::int AS end_line,jsonb_array_length(symbol->'parameters') AS parameters
          FROM catalog.syntax_symbol WHERE repo_id=? AND contract=?
            AND symbol->>'kind' IN ('function','async_function','method','arrow','component')
        )
        SELECT file_id,path,hash,name,start_line,end_line,'length' AS rule,end_line-start_line+1 AS observed
          FROM definitions WHERE end_line-start_line+1>60
        UNION ALL
        SELECT file_id,path,hash,name,start_line,end_line,'parameters' AS rule,parameters AS observed
          FROM definitions WHERE parameters>6
        ORDER BY rule,observed DESC,path,start_line LIMIT 100
        """,
        repo,
        SyntaxParser.VERSION);
  }
}
