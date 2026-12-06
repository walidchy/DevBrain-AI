package dev.devbrain.repository;

import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/v1/repositories/{repo}/improvements")
final class ImprovementApi {
  private static final String ROW =
      "SELECT id,title,notes,priority,status,created_at,updated_at FROM catalog.improvement WHERE"
          + " repo_id=?";
  private final Catalog catalog;

  ImprovementApi(Catalog catalog) {
    this.catalog = catalog;
  }

  record Task(String title, String notes, String priority, String status) {}

  @GetMapping
  List<JsonNode> list(@PathVariable UUID repo) {
    catalog.repository(repo);
    return catalog.rows(ROW + " ORDER BY updated_at DESC LIMIT 250", repo);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  JsonNode create(@PathVariable UUID repo, @RequestBody Task task) {
    return catalog.tx.execute(
        tx -> {
          catalog.lock(repo);
          String title = validatedTitle(task);
          if (catalog.db.queryForObject(
                  "SELECT count(*) FROM catalog.improvement WHERE repo_id=?", Integer.class, repo)
              >= 250)
            throw Catalog.problem(
                HttpStatus.CONFLICT, "This repository has reached its 250-task limit.");
          UUID id = UUID.randomUUID();
          catalog.db.update(
              "INSERT INTO catalog.improvement(id,repo_id,title,notes,priority,status) VALUES"
                  + " (?,?,?,?,?,?)",
              id,
              repo,
              title,
              task.notes(),
              task.priority(),
              task.status());
          return catalog.one(ROW + " AND id=?", repo, id);
        });
  }

  @PatchMapping("/{task}")
  JsonNode update(@PathVariable UUID repo, @PathVariable UUID task, @RequestBody Task payload) {
    return catalog.tx.execute(
        tx -> {
          String title = validatedTitle(payload);
          if (catalog.db.update(
                  """
                  UPDATE catalog.improvement SET title=?,notes=?,priority=?,status=?,updated_at=clock_timestamp()
                  WHERE repo_id=? AND id=?
                  """,
                  title,
                  payload.notes(),
                  payload.priority(),
                  payload.status(),
                  repo,
                  task)
              == 0) throw Catalog.problem(HttpStatus.NOT_FOUND, "Improvement task not found.");
          return catalog.one(ROW + " AND id=?", repo, task);
        });
  }

  @DeleteMapping("/{task}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void delete(@PathVariable UUID repo, @PathVariable UUID task) {
    if (catalog.db.update("DELETE FROM catalog.improvement WHERE repo_id=? AND id=?", repo, task)
        == 0) throw Catalog.problem(HttpStatus.NOT_FOUND, "Improvement task not found.");
  }

  private static String validatedTitle(Task task) {
    String title = task.title() == null ? "" : task.title().strip();
    if (title.isEmpty()
        || title.length() > 160
        || title.chars().anyMatch(Character::isISOControl)
        || task.notes() == null
        || task.notes().length() > 4000
        || task.notes().indexOf(0) >= 0
        || task.priority() == null
        || !Set.of("Low", "Normal", "High").contains(task.priority())
        || task.status() == null
        || !Set.of("Open", "In progress", "Done").contains(task.status()))
      throw Catalog.problem(
          HttpStatus.BAD_REQUEST, "Check the task title, notes, status and priority.");
    return title;
  }
}
