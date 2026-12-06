package dev.devbrain.repository;

import java.io.IOException;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.CancellationException;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
final class TextSearchIndex {
  static final int VERSION = 1;
  private static final Pattern CAMEL = Pattern.compile("([a-z0-9])([A-Z])");
  private final Catalog catalog;

  TextSearchIndex(Catalog catalog) {
    this.catalog = catalog;
  }

  record Chunk(int start, int end, String terms) {}

  record FileChunks(UUID file, String hash, List<Chunk> chunks) {}

  static String words(String text) {
    return CAMEL.matcher(text).replaceAll("$1 $2").replace('_', ' ');
  }

  static List<Chunk> chunks(String text) {
    var source = text.lines().limit(2000).toList();
    var result = new ArrayList<Chunk>();
    for (int offset = 0; offset < source.size(); offset += 28) {
      int end = Math.min(source.size(), offset + 32);
      String terms = words(String.join("\n", source.subList(offset, end)));
      result.add(new Chunk(offset + 1, end, terms.substring(0, Math.min(8192, terms.length()))));
    }
    return result;
  }

  List<FileChunks> build(
      UUID repo, UUID scan, Path root, Collection<RepositoryScanner.FileEntry> files) {
    var cache = new HashMap<UUID, String>();
    catalog.db.query(
        """
        SELECT f.id,f.hash FROM catalog.indexed_file f
        JOIN catalog.search_chunk s ON s.file_id=f.id AND s.content_hash=f.hash
        WHERE f.repo_id=? AND s.version=? AND s.start_line=1
        """,
        r -> {
          cache.put(r.getObject(1, UUID.class), r.getString(2));
        },
        repo,
        VERSION);
    int changedBytes = 0, checked = 0;
    var result = new ArrayList<FileChunks>();
    for (var file : files) {
      if (++checked % 32 == 0
          && !Boolean.TRUE.equals(
              catalog.db.queryForObject(
                  """
                  SELECT EXISTS(SELECT FROM catalog.scan WHERE id=? AND state='Scanning')
                  """,
                  Boolean.class,
                  scan))) throw new CancellationException();
      if (file.hash().equals(cache.get(file.id()))
          || file.size() > 131072
          || file.size() == 0
          || changedBytes + file.size() > 2500000) continue;
      try {
        String source = catalog.scanner.preview(root, file);
        changedBytes += file.size();
        result.add(new FileChunks(file.id(), file.hash(), chunks(source)));
      } catch (IOException | IllegalArgumentException ignored) {
        // A changed or excluded file can be reindexed on the next scan.
      }
    }
    return result;
  }

  void publish(List<FileChunks> changes) {
    for (var file : changes) {
      catalog.db.update("DELETE FROM catalog.search_chunk WHERE file_id=?", file.file());
      catalog.db.batchUpdate(
          """
          INSERT INTO catalog.search_chunk(file_id,content_hash,version,start_line,end_line,terms)
          VALUES (?,?,?,?,?,to_tsvector('english',?))
          """,
          file.chunks(),
          100,
          (s, chunk) -> {
            s.setObject(1, file.file());
            s.setString(2, file.hash());
            s.setInt(3, VERSION);
            s.setInt(4, chunk.start());
            s.setInt(5, chunk.end());
            s.setString(6, chunk.terms());
          });
    }
    catalog.db.update(
        """
        DELETE FROM catalog.search_chunk s USING catalog.indexed_file f
        WHERE f.id=s.file_id AND f.hash<>s.content_hash
        """);
  }
}
