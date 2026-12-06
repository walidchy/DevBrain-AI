package dev.devbrain.repository;

import java.io.IOException;
import java.nio.file.Path;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.CancellationException;
import org.springframework.stereotype.Component;

@Component
final class SyntaxIndex {
  private final Catalog catalog;
  private final SyntaxParser parser;

  SyntaxIndex(Catalog catalog, SyntaxParser parser) {
    this.catalog = catalog;
    this.parser = parser;
  }

  record Change(UUID file, String hash, SyntaxParser.Attempt attempt) {}

  List<Change> analyze(
      UUID repo, UUID scan, Path root, Collection<RepositoryScanner.FileEntry> files) {
    var supported = files.stream().filter(f -> !SyntaxParser.format(f.path()).isEmpty()).toList();
    catalog.db.update(
        "INSERT INTO catalog.syntax_run(scan_id,supported,unsupported) VALUES (?,?,?)",
        scan,
        supported.size(),
        files.size() - supported.size());
    var cache = new HashMap<UUID, String>();
    catalog.db.query(
        "SELECT file_id,hash FROM catalog.current_syntax WHERE repo_id=? AND contract=?",
        r -> {
          cache.put(r.getObject(1, UUID.class), r.getString(2));
        },
        repo,
        SyntaxParser.VERSION);
    var changes = new ArrayList<Change>();
    int bytes = 0, processed = 0, reused = 0;
    long deadline = System.nanoTime() + Duration.ofMinutes(4).toNanos();
    for (var file : supported) {
      if (file.hash().equals(cache.get(file.id()))) reused++;
      else {
        SyntaxParser.Attempt attempt;
        if (file.size() > SyntaxParser.INPUT)
          attempt = SyntaxParser.Attempt.failure("limit_exceeded");
        else if (bytes >= 12000000 || System.nanoTime() > deadline)
          attempt = SyntaxParser.Attempt.failure("run_limit");
        else {
          try {
            attempt = parser.parse(file, catalog.scanner.preview(root, file));
          } catch (IOException | IllegalArgumentException e) {
            attempt = SyntaxParser.Attempt.failure("stale");
          }
        }
        if (attempt.facts() != null) bytes += attempt.facts().length() * 2;
        changes.add(new Change(file.id(), file.hash(), attempt));
      }
      if (catalog.db.update(
              """
              UPDATE catalog.syntax_run SET processed=?,reused=? WHERE scan_id=?
              AND EXISTS (SELECT FROM catalog.scan WHERE id=? AND state='Scanning')
              """,
              ++processed,
              reused,
              scan,
              scan)
          == 0) throw new CancellationException();
    }
    return changes;
  }

  void publish(UUID scan, List<Change> changes) {
    catalog.db.batchUpdate(
        """
        INSERT INTO catalog.file_syntax(file_id,scan_id,attempt_hash,contract,status,success_hash,facts)
        VALUES (?,?,?,?,?,?,?::jsonb) ON CONFLICT(file_id) DO UPDATE SET scan_id=excluded.scan_id,
        attempt_hash=excluded.attempt_hash,contract=excluded.contract,status=excluded.status,
        success_hash=coalesce(excluded.success_hash,catalog.file_syntax.success_hash),
        facts=coalesce(excluded.facts,catalog.file_syntax.facts)
        """,
        changes,
        100,
        (s, c) -> {
          s.setObject(1, c.file());
          s.setObject(2, scan);
          s.setString(3, c.hash());
          s.setString(4, SyntaxParser.VERSION);
          s.setString(5, c.attempt.status());
          s.setString(6, c.attempt.facts() == null ? null : c.hash());
          s.setString(7, c.attempt.facts());
        });
    catalog.db.update(
        "UPDATE catalog.syntax_run SET finished_at=clock_timestamp(),failures=? WHERE scan_id=?",
        changes.stream().filter(c -> !c.attempt.status().equals("ok")).count(),
        scan);
  }
}
