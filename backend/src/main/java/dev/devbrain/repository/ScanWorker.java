package dev.devbrain.repository;

import java.io.IOException;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.CancellationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.scheduling.annotation.*;
import org.springframework.stereotype.Component;

@Component
@EnableScheduling
class ScanWorker {
  private final Catalog catalog;
  private final String access;
  private boolean recovered;
  private final SyntaxIndex syntax;
  private final TextSearchIndex textSearch;

  ScanWorker(
      Catalog catalog,
      SyntaxIndex syntax,
      TextSearchIndex textSearch,
      @Value("${DEVBRAIN_ACCESS_TOKEN:}") String access) {
    this.catalog = catalog;
    this.syntax = syntax;
    this.textSearch = textSearch;
    this.access = access;
  }

  @Scheduled(fixedDelay = 700)
  void tick() {
    if (access.length() < 32) return;
    try {
      if (!recovered) {
        catalog.db.update(
            "UPDATE catalog.scan SET state='Failed',error='Service interrupted. Refresh to"
                + " retry.',finished_at=now() WHERE state='Scanning'");
        recovered = true;
      }
      var jobs =
          catalog.db.query(
              """
              UPDATE catalog.scan SET state='Scanning' WHERE id=(SELECT id FROM catalog.scan WHERE state='Pending'
              ORDER BY started_at LIMIT 1 FOR UPDATE SKIP LOCKED) AND state='Pending' RETURNING id,repo_id
              """,
              (r, i) -> new UUID[] {r.getObject(1, UUID.class), r.getObject(2, UUID.class)});
      if (!jobs.isEmpty()) run(jobs.getFirst()[0], jobs.getFirst()[1]);
    } catch (DataAccessException unavailable) {
      recovered = false;
    }
  }

  void run(UUID scan, UUID repo) {
    try {
      Path root = Path.of(catalog.repository(repo).get("root").asString());
      var prior = catalog.prior(repo);
      var result =
          catalog.scanner.scan(
              root,
              prior,
              (visited, indexed) -> {
                int changed =
                    catalog.db.update(
                        "UPDATE catalog.scan SET visited=?,indexed=? WHERE id=? AND"
                            + " state='Scanning'",
                        visited,
                        indexed,
                        scan);
                if (changed == 0) throw new CancellationException();
              });
      var changes = syntax.analyze(repo, scan, root, result.files().values());
      var chunks = textSearch.build(repo, scan, root, result.files().values());
      catalog.tx.executeWithoutResult(
          status -> {
            publish(repo, scan, result, prior);
            syntax.publish(scan, changes);
            textSearch.publish(chunks);
          });
    } catch (CancellationException ignored) {
      // The cancellation transaction already owns the terminal state.
    } catch (Exception ex) {
      String error =
          ex instanceof RepositoryScanner.Limit
              ? ex.getMessage()
              : ex instanceof IOException
                  ? "Repository or ignore policy is unreadable. Check access and refresh."
                  : "Index could not be published. Refresh to retry.";
      catalog.db.update(
          "UPDATE catalog.scan SET state='Failed',error=?,finished_at=now() WHERE id=? AND"
              + " state='Scanning'",
          error,
          scan);
    }
  }

  private void publish(
      UUID repo,
      UUID scan,
      RepositoryScanner.Result result,
      Map<String, RepositoryScanner.FileEntry> prior) {
    catalog.lock(repo);
    var states =
        catalog.db.queryForList(
            "SELECT state FROM catalog.scan WHERE id=? FOR UPDATE", String.class, scan);
    if (states.isEmpty() || !states.getFirst().equals("Scanning"))
      throw new CancellationException();
    var changed = new ArrayList<RepositoryScanner.FileEntry>();
    var technologies = new LinkedHashSet<>(result.markers());
    var languages = new TreeMap<String, Integer>();
    long lines = 0, bytes = 0, sourceLines = 0;
    int added = 0, modified = 0, unchanged = 0;
    for (var file : result.files().values()) {
      var old = prior.remove(file.path());
      if (old == null) added++;
      else if (!old.hash().equals(file.hash())) modified++;
      else unchanged++;
      if (!file.equals(old)) changed.add(file);
      technologies.addAll(file.evidence());
      languages.merge(file.language(), 1, Integer::sum);
      lines += file.lines();
      bytes += file.size();
      if (!Set.of("JSON", "XML", "YAML", "TOML", "Markdown", "Text", "Properties")
          .contains(file.language())) sourceLines += file.lines();
    }
    catalog.db.batchUpdate(
        "DELETE FROM catalog.indexed_file WHERE repo_id=? AND path=?",
        prior.keySet(),
        200,
        (s, path) -> {
          s.setObject(1, repo);
          s.setString(2, path);
        });
    catalog.db.batchUpdate(
        """
        INSERT INTO catalog.indexed_file(id,repo_id,path,language,size,lines,hash,modified_at,evidence) VALUES(?,?,?,?,?,?,?,?,?::jsonb)
        ON CONFLICT(repo_id,path) DO UPDATE SET language=excluded.language,size=excluded.size,lines=excluded.lines,
        hash=excluded.hash,modified_at=excluded.modified_at,evidence=excluded.evidence
        """,
        changed,
        200,
        (s, f) -> {
          s.setObject(1, f.id());
          s.setObject(2, repo);
          s.setString(3, f.path());
          s.setString(4, f.language());
          s.setLong(5, f.size());
          s.setInt(6, f.lines());
          s.setString(7, f.hash());
          s.setString(8, f.modified());
          s.setString(9, catalog.json.writeValueAsString(f.evidence()));
        });
    catalog.db.update("DELETE FROM catalog.technology WHERE repo_id=?", repo);
    catalog.db.batchUpdate(
        "INSERT INTO catalog.technology VALUES(?,?,?,?)",
        technologies,
        100,
        (s, t) -> {
          s.setObject(1, repo);
          s.setString(2, t.name());
          s.setString(3, t.evidence());
          s.setString(4, t.confidence());
        });
    var git = result.git();
    catalog.db.update(
        """
        INSERT INTO catalog.git_metadata VALUES(?,?,?,?,?::jsonb) ON CONFLICT(repo_id) DO UPDATE SET
        branch=excluded.branch,revision=excluded.revision,remote=excluded.remote,history=excluded.history
        """,
        repo,
        git.branch(),
        git.revision(),
        git.remote(),
        catalog.json.writeValueAsString(git.history()));
    catalog.db.update(
        """
        INSERT INTO catalog.statistics(repo_id,files,lines,bytes,languages,structure,source_lines) VALUES(?,?,?,?,?::jsonb,?::jsonb,?)
        ON CONFLICT(repo_id) DO UPDATE SET files=excluded.files,lines=excluded.lines,bytes=excluded.bytes,
        languages=excluded.languages,structure=excluded.structure,source_lines=excluded.source_lines
        """,
        repo,
        result.files().size(),
        lines,
        bytes,
        catalog.json.writeValueAsString(languages),
        catalog.json.writeValueAsString(result.structure()),
        sourceLines);
    catalog.db.update(
        "UPDATE catalog.repository SET last_scan_at=clock_timestamp() WHERE id=?", repo);
    catalog.db.update(
        "UPDATE catalog.scan SET"
            + " state='Completed',finished_at=clock_timestamp(),added=?,modified=?,deleted=?,unchanged=?"
            + " WHERE id=?",
        added,
        modified,
        prior.size(),
        unchanged,
        scan);
  }
}
