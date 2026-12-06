package dev.devbrain.repository;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.*;

@Service
class Catalog {
  final JdbcTemplate db;
  final TransactionTemplate tx;
  final ObjectMapper json;
  final RepositoryScanner scanner;

  Catalog(JdbcTemplate db, TransactionTemplate tx, ObjectMapper json, RepositoryScanner scanner) {
    this.db = db;
    this.tx = tx;
    this.json = json;
    this.scanner = scanner;
  }

  static ResponseStatusException problem(HttpStatus status, String message) {
    return new ResponseStatusException(status, message);
  }

  List<JsonNode> rows(String query, Object... args) {
    return db.query(
        "SELECT row_to_json(r)::text FROM (" + query + ") r",
        (r, i) -> json.readTree(r.getString(1)),
        args);
  }

  JsonNode one(String query, Object... args) {
    var rows = rows(query, args);
    if (rows.isEmpty()) throw problem(HttpStatus.NOT_FOUND, "Catalog entry not found.");
    return rows.getFirst();
  }

  static final String REPOSITORIES =
      """
      SELECT r.id,r.name,r.description,r.root,r.archived,r.imported_at,r.last_scan_at,
             g.branch,g.revision,g.remote,st.files,
             (SELECT state FROM catalog.scan WHERE repo_id=r.id ORDER BY started_at DESC LIMIT 1) AS scan_state
      FROM catalog.repository r LEFT JOIN catalog.git_metadata g ON g.repo_id=r.id
      LEFT JOIN catalog.statistics st ON st.repo_id=r.id
      """;

  JsonNode repository(UUID id) {
    return one(REPOSITORIES + " WHERE r.id=?", id);
  }

  JsonNode register(String location, String name, String description) {
    Path path = SafeDirectory.location(location);
    String canonical;
    try (var root = SafeDirectory.open(path)) {
      GitFacts.inspect(root, false);
      canonical = path.toRealPath().toString();
    } catch (IOException | IllegalArgumentException ex) {
      throw problem(
          HttpStatus.BAD_REQUEST, "Choose a readable, standalone local Git working tree.");
    }
    String label = name == null || name.isBlank() ? path.getFileName().toString() : name.strip();
    String note = description == null ? "" : description.strip();
    if (label.length() > 120
        || note.length() > 500
        || (label + note).chars().anyMatch(Character::isISOControl))
      throw problem(HttpStatus.BAD_REQUEST, "Use a short name and a single-line description.");
    UUID id = UUID.randomUUID();
    try {
      return tx.execute(
          status -> {
            db.update(
                "INSERT INTO catalog.repository(id,name,description,root,root_key) VALUES"
                    + " (?,?,?,?,?)",
                id,
                label,
                note,
                canonical,
                SafeDirectory.WINDOWS ? canonical.toLowerCase(Locale.ROOT) : canonical);
            enqueue(id);
            return repository(id);
          });
    } catch (DuplicateKeyException e) {
      throw problem(HttpStatus.CONFLICT, "This directory is already registered.");
    }
  }

  boolean lock(UUID id) {
    var locked =
        db.queryForList(
            "SELECT archived FROM catalog.repository WHERE id=? FOR UPDATE", Boolean.class, id);
    if (locked.isEmpty()) throw problem(HttpStatus.NOT_FOUND, "Repository not found.");
    return locked.getFirst();
  }

  void requireIdle(UUID id) {
    if (db.queryForObject(
            "SELECT count(*) FROM catalog.scan WHERE repo_id=? AND state IN ('Pending','Scanning')",
            Integer.class,
            id)
        > 0) throw problem(HttpStatus.CONFLICT, "Wait for the active scan or cancel it.");
  }

  JsonNode enqueue(UUID id) {
    return tx.execute(
        status -> {
          if (lock(id))
            throw problem(HttpStatus.CONFLICT, "Restore this repository before scanning.");
          requireIdle(id);
          if (db.queryForObject(
                  "SELECT count(*) FROM catalog.scan WHERE state='Pending'", Integer.class)
              >= 16)
            throw problem(HttpStatus.SERVICE_UNAVAILABLE, "The scan queue is full. Retry later.");
          UUID scan = UUID.randomUUID();
          db.update("INSERT INTO catalog.scan(id,repo_id,state) VALUES (?,?,'Pending')", scan, id);
          return one("SELECT * FROM catalog.scan WHERE id=?", scan);
        });
  }

  void change(UUID id, Boolean archived) {
    tx.executeWithoutResult(
        status -> {
          lock(id);
          requireIdle(id);
          if (archived == null) db.update("DELETE FROM catalog.repository WHERE id=?", id);
          else db.update("UPDATE catalog.repository SET archived=? WHERE id=?", archived, id);
        });
  }

  RepositoryScanner.FileEntry entry(java.sql.ResultSet r) throws java.sql.SQLException {
    return new RepositoryScanner.FileEntry(
        r.getObject("id", UUID.class),
        r.getString("path"),
        r.getString("language"),
        r.getLong("size"),
        r.getInt("lines"),
        r.getString("hash"),
        r.getString("modified_at"),
        Arrays.asList(json.readValue(r.getString("evidence"), Technology[].class)));
  }

  Map<String, RepositoryScanner.FileEntry> prior(UUID repo) {
    var result = new HashMap<String, RepositoryScanner.FileEntry>();
    db.query(
        "SELECT * FROM catalog.indexed_file WHERE repo_id=?",
        r -> {
          var f = entry(r);
          result.put(f.path(), f);
        },
        repo);
    return result;
  }

  String preview(UUID repo, UUID file) {
    var metadata = repository(repo);
    if (metadata.get("archived").asBoolean())
      throw problem(HttpStatus.CONFLICT, "Restore this repository to read source.");
    var entries =
        db.query(
            "SELECT * FROM catalog.indexed_file WHERE repo_id=? AND id=?",
            (r, i) -> entry(r),
            repo,
            file);
    if (entries.isEmpty()) throw problem(HttpStatus.NOT_FOUND, "Indexed file not found.");
    try {
      return scanner.preview(Path.of(metadata.get("root").asString()), entries.getFirst());
    } catch (IOException | IllegalArgumentException e) {
      throw problem(HttpStatus.CONFLICT, "File changed, moved or is excluded. Refresh the index.");
    }
  }
}
