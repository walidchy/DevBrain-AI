package dev.devbrain.repository;

import static java.nio.file.LinkOption.NOFOLLOW_LINKS;

import com.sun.jna.platform.win32.*;
import java.io.*;
import java.nio.channels.Channels;
import java.nio.file.*;
import java.nio.file.attribute.*;
import java.util.*;

/** Traverse through directory handles. Windows pins each ancestor against rename/reparse. */
final class SafeDirectory implements AutoCloseable {
  static final boolean WINDOWS = File.separatorChar == '\\';
  final Path path;
  private final SecureDirectoryStream<Path> unix;
  private final WinNT.HANDLE pin;
  private final List<SafeDirectory> ancestors = new ArrayList<>();

  private SafeDirectory(Path path, SecureDirectoryStream<Path> unix, WinNT.HANDLE pin) {
    this.path = path;
    this.unix = unix;
    this.pin = pin;
  }

  static Path location(String input) {
    if (input == null
        || input.isBlank()
        || input.length() > 1000
        || input.startsWith("\\\\")
        || input.startsWith("//"))
      throw new IllegalArgumentException("Choose an absolute local repository directory.");
    Path p = Path.of(input);
    if (!p.isAbsolute() || p.getNameCount() == 0 || !p.equals(p.normalize()))
      throw new IllegalArgumentException("Choose an absolute path without traversal.");
    for (Path component : p) name(component.toString());
    return p;
  }

  static void name(String n) {
    if (n.isBlank()
        || n.equals(".")
        || n.equals("..")
        || n.matches(".*[\\\\/:\\p{Cntrl}].*")
        || (WINDOWS
            && (n.endsWith(".")
                || n.endsWith(" ")
                || n.matches("(?i)(con|aux|prn|nul|com[0-9]|lpt[0-9])(\\..*)?"))))
      throw new IllegalArgumentException("Unsupported path component.");
  }

  static SafeDirectory open(Path p) throws IOException {
    Path root = p.getRoot();
    SafeDirectory current;
    if (WINDOWS) {
      if (Kernel32.INSTANCE.GetDriveType(root.toString()) != 3)
        throw new IOException("Choose a local fixed disk.");
      current = new SafeDirectory(root, null, lock(root, true));
    } else {
      var stream = Files.newDirectoryStream(root);
      if (!(stream instanceof SecureDirectoryStream<Path> secure)) {
        stream.close();
        throw new IOException("Secure directory traversal is unavailable.");
      }
      current = new SafeDirectory(root, secure, null);
    }
    List<SafeDirectory> parents = new ArrayList<>();
    try {
      for (Path part : p) {
        parents.add(current);
        current = current.child(part.toString());
      }
      current.ancestors.addAll(parents);
      return current;
    } catch (Exception ex) {
      for (var parent : parents.reversed()) parent.close();
      throw ex;
    }
  }

  private static WinNT.HANDLE lock(Path path, boolean directory) throws IOException {
    var api = Kernel32.INSTANCE;
    var handle =
        api.CreateFile(
            path.toString(),
            0x80,
            WinNT.FILE_SHARE_READ,
            null,
            WinNT.OPEN_EXISTING,
            0x00200000 | 0x02000000,
            null); // OPEN_REPARSE_POINT | BACKUP_SEMANTICS
    if (WinBase.INVALID_HANDLE_VALUE.equals(handle))
      throw new IOException("Cannot pin local entry.");
    int flags = api.GetFileAttributes(path.toString());
    if (flags == -1 || (flags & 0x400) != 0 || ((flags & 0x10) != 0) != directory) {
      api.CloseHandle(handle);
      throw new IOException("Linked or unsupported entry.");
    }
    if (!directory) {
      // FILE_STANDARD_INFO.NumberOfLinks follows two LARGE_INTEGER fields.
      try (var info = new com.sun.jna.Memory(24)) {
        if (!api.GetFileInformationByHandleEx(handle, 1, info, new WinDef.DWORD(24))
            || info.getInt(16) != 1) {
          api.CloseHandle(handle);
          throw new IOException("Cannot read a multiply-linked file.");
        }
      }
    }
    return handle;
  }

  SafeDirectory child(String n) throws IOException {
    name(n);
    Path target = path.resolve(n);
    return WINDOWS
        ? new SafeDirectory(target, null, lock(target, true))
        : new SafeDirectory(target, unix.newDirectoryStream(Path.of(n), NOFOLLOW_LINKS), null);
  }

  BasicFileAttributes stat(String n) throws IOException {
    name(n);
    if (WINDOWS) {
      if ((Kernel32.INSTANCE.GetFileAttributes(path.resolve(n).toString()) & 0x400) != 0)
        throw new IOException("Reparse point skipped.");
      return Files.readAttributes(path.resolve(n), BasicFileAttributes.class, NOFOLLOW_LINKS);
    }
    return unix.getFileAttributeView(Path.of(n), BasicFileAttributeView.class, NOFOLLOW_LINKS)
        .readAttributes();
  }

  interface EntryVisitor {
    void visit(String name) throws IOException;
  }

  void entries(EntryVisitor visitor) throws IOException {
    if (WINDOWS) {
      try (var stream = Files.newDirectoryStream(path)) {
        for (Path entry : stream) visitor.visit(entry.getFileName().toString());
      }
    } else for (Path entry : unix) visitor.visit(entry.getFileName().toString());
  }

  byte[] read(String n, int max) throws IOException {
    return read(n, max, 0, true);
  }

  byte[] read(String n, int max, long offset, boolean whole) throws IOException {
    name(n);
    var attrs = stat(n);
    if (!WINDOWS
        && Files.getFileStore(path).supportsFileAttributeView("unix")
        && ((Number) Files.getAttribute(path.resolve(n), "unix:nlink", NOFOLLOW_LINKS)).intValue()
            != 1) throw new IOException("Cannot read a multiply-linked file.");
    if (!attrs.isRegularFile() || whole && attrs.size() > max)
      throw new IOException("File is unavailable or too large.");
    var filePin = WINDOWS ? lock(path.resolve(n), false) : null;
    try (var channel =
            WINDOWS
                ? Files.newByteChannel(
                    path.resolve(n), Set.of(StandardOpenOption.READ, NOFOLLOW_LINKS))
                : unix.newByteChannel(Path.of(n), Set.of(StandardOpenOption.READ, NOFOLLOW_LINKS));
        var stream = Channels.newInputStream(channel)) {
      channel.position(offset);
      byte[] data = stream.readNBytes(whole ? max + 1 : max);
      if (whole && data.length > max) throw new IOException("File exceeds limit.");
      return data;
    } finally {
      if (filePin != null) Kernel32.INSTANCE.CloseHandle(filePin);
    }
  }

  boolean exists(String n) throws IOException {
    name(n);
    if (WINDOWS) {
      int flags = Kernel32.INSTANCE.GetFileAttributes(path.resolve(n).toString());
      if (flags != -1) return true;
      int error = Kernel32.INSTANCE.GetLastError();
      if (error == 2 || error == 3) return false;
      throw new IOException("Cannot inspect entry.");
    }
    try {
      stat(n);
      return true;
    } catch (NoSuchFileException e) {
      return false;
    }
  }

  @Override
  public void close() throws IOException {
    if (pin != null) Kernel32.INSTANCE.CloseHandle(pin);
    if (unix != null) unix.close();
    for (var parent : ancestors.reversed()) parent.close();
  }
}
