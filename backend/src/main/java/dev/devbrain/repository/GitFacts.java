package dev.devbrain.repository;

import java.io.*;
import java.net.URI;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.zip.InflaterInputStream;
import org.eclipse.jgit.lib.Config;
import org.eclipse.jgit.revwalk.RevCommit;

/** Only known local records are read. Includes, alternates, filters and hooks have no role here. */
record GitFacts(String branch, String revision, String remote, List<Commit> history) {
  record Commit(String hash, String subject, String date) {}

  private static final int LIMIT = 128 * 1024;

  static GitFacts inspect(SafeDirectory root, boolean history) throws IOException {
    try (var git = root.child(".git");
        var objects = git.child("objects")) {
      String head = text(git.read("HEAD", 2048)).strip();
      String branch = "Detached HEAD", sha = head;
      if (head.startsWith("ref: refs/heads/")) {
        String ref = head.substring(5);
        branch = ref.substring(11);
        if (!branch.matches("[\\p{L}\\p{N}_./-]{1,180}")) throw new IOException("Invalid branch.");
        sha = ref(git, ref.split("/"), 0);
        if (sha.isEmpty() && git.exists("packed-refs")) {
          for (String line : text(git.read("packed-refs", 1024 * 1024)).lines().toList())
            if (line.endsWith(" " + ref)) sha = line.split(" ", 2)[0];
        }
      }
      if (!(sha.isEmpty() || sha.matches("[0-9a-f]{40}")))
        throw new IOException("Unsupported Git revision.");
      var commits = new ArrayList<Commit>();
      String cursor = sha;
      while (history && !cursor.isEmpty() && commits.size() < 8) {
        RevCommit c = commit(objects, cursor);
        if (c == null) break;
        String subject = c.getShortMessage().replaceAll("\\p{Cntrl}", " ");
        if (SourcePolicy.sensitive(subject)) subject = "Sensitive commit subject withheld";
        commits.add(
            new Commit(
                cursor,
                subject.substring(0, Math.min(140, subject.length())),
                Instant.ofEpochSecond(c.getCommitTime()).toString()));
        cursor = c.getParentCount() == 0 ? "" : c.getParent(0).name();
      }
      return new GitFacts(branch, sha, remote(git), commits);
    }
  }

  private static String ref(SafeDirectory dir, String[] parts, int i) throws IOException {
    String n = parts[i];
    SafeDirectory.name(n);
    if (!dir.exists(n)) return "";
    if (i == parts.length - 1) return text(dir.read(n, 256)).strip();
    try (var child = dir.child(n)) {
      return ref(child, parts, i + 1);
    }
  }

  private static String text(byte[] data) {
    return new String(data, StandardCharsets.UTF_8);
  }

  private static String remote(SafeDirectory git) throws IOException {
    if (!git.exists("config")) return "";
    try {
      var config = new Config();
      config.fromText(text(git.read("config", LIMIT)));
      String raw = config.getString("remote", "origin", "url");
      if (raw == null) return "";
      if (raw.matches("[\\w.-]+@[\\w.-]+:[\\w./-]+"))
        raw = "ssh://" + raw.substring(raw.indexOf('@') + 1).replaceFirst(":", "/");
      URI uri = URI.create(raw);
      if (uri.getHost() == null
          || uri.getPath() == null
          || !uri.getPath().matches("/[\\w./-]{1,240}")
          || SourcePolicy.sensitive(uri.getPath())) return "Configured (location withheld)";
      return uri.getHost() + uri.getPath();
    } catch (Exception ex) {
      return "Configured metadata unavailable";
    }
  }

  private static RevCommit commit(SafeDirectory objects, String sha) throws IOException {
    byte[] body = null;
    if (objects.exists(sha.substring(0, 2))) {
      try (var bucket = objects.child(sha.substring(0, 2))) {
        String n = sha.substring(2);
        if (bucket.exists(n)) {
          byte[] raw = inflate(bucket.read(n, LIMIT), 0);
          int nul = 0;
          while (nul < raw.length && raw[nul] != 0) nul++;
          if (nul < raw.length
              && text(Arrays.copyOf(raw, nul)).equals("commit " + (raw.length - nul - 1)))
            body = Arrays.copyOfRange(raw, nul + 1, raw.length);
        }
      }
    }
    if (body == null && objects.exists("pack")) {
      try (var pack = objects.child("pack")) {
        var indices = new ArrayList<String>();
        pack.entries(
            n -> {
              if (n.matches("pack-[0-9a-f]{40}\\.idx") && indices.size() < 16) indices.add(n);
            });
        for (String index : indices) {
          long offset = offset(pack.read(index, 4 * 1024 * 1024), HexFormat.of().parseHex(sha));
          if (offset < 0) continue;
          byte[] data = pack.read(index.replace(".idx", ".pack"), LIMIT, offset, false);
          if (data.length < 2 || (data[0] >> 4 & 7) != 1) break;
          int start = 0;
          while (start < data.length && (data[start++] & 128) != 0) {}
          body = inflate(data, start);
          break;
        }
      }
    }
    if (body == null) return null;
    var parsed = RevCommit.parse(body);
    return parsed.name().equals(sha) ? parsed : null;
  }

  private static byte[] inflate(byte[] data, int start) throws IOException {
    try (var in =
        new InflaterInputStream(new ByteArrayInputStream(data, start, data.length - start))) {
      byte[] result = in.readNBytes(LIMIT + 1);
      if (result.length > LIMIT) throw new IOException("Oversized Git metadata.");
      return result;
    }
  }

  // Pack index v2 stores sorted SHA-1s, CRCs and offsets after its fanout table.
  private static long offset(byte[] index, byte[] sha) {
    var b = ByteBuffer.wrap(index);
    if (index.length < 1032 || b.getInt(0) != 0xff744f63 || b.getInt(4) != 2) return -1;
    int count = b.getInt(1028);
    if (count < 0 || 1032L + 28L * count > index.length) return -1;
    int low = 0, high = count - 1;
    while (low <= high) {
      int mid = (high + low) >>> 1, pos = 1032 + 20 * mid;
      int cmp = Arrays.compareUnsigned(index, pos, pos + 20, sha, 0, 20);
      if (cmp == 0) return b.getInt(1032 + 24 * count + 4 * mid);
      if (cmp < 0) low = mid + 1;
      else high = mid - 1;
    }
    return -1;
  }
}
