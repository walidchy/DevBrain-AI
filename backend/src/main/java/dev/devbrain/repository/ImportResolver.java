package dev.devbrain.repository;

import java.util.*;

final class ImportResolver {
  private static final List<String> SCRIPT =
      List.of(".ts", ".tsx", ".js", ".jsx", ".mts", ".cts", ".mjs", ".cjs");

  record Resolution(String state, String target) {}

  static Resolution resolve(
      String path, String language, String module, String name, Set<String> files) {
    if (language.equals("Python")) {
      if (module == null || !module.startsWith(".")) return new Resolution("unresolved", null);
      int level = 0;
      while (level < module.length() && module.charAt(level) == '.') level++;
      List<String> parts = new ArrayList<>(List.of(path.split("/")));
      for (int i = 0; i < level; i++) {
        if (parts.isEmpty()) return new Resolution("unresolved", null);
        parts.removeLast();
      }
      String suffix = module.substring(level).replace('.', '/');
      if (!suffix.isEmpty()) parts.add(suffix);
      String base = String.join("/", parts);
      String child = (base.isEmpty() ? "" : base + "/") + name;
      var targets = new LinkedHashSet<String>();
      if (name.matches("[\\p{L}\\p{N}_]+")) pythonCandidates(child, files, targets);
      if (!base.isEmpty()) pythonCandidates(base, files, targets);
      else if (files.contains("__init__.py")) targets.add("__init__.py");
      return result(targets);
    }
    if (module == null) return new Resolution("unresolved", null);
    if (!module.startsWith("./") && !module.startsWith("../")) {
      return new Resolution(module.startsWith("node:") ? "external" : "unresolved", null);
    }
    String base = relative(path, module);
    if (base == null) return new Resolution("unresolved", null);
    if (files.contains(base)) return new Resolution("confirmed", base);
    var targets = new LinkedHashSet<String>();
    for (String suffix : SCRIPT) {
      if (files.contains(base + suffix)) targets.add(base + suffix);
      if (files.contains(base + "/index" + suffix)) targets.add(base + "/index" + suffix);
    }
    return result(targets);
  }

  private static Resolution result(Set<String> targets) {
    return targets.size() == 1
        ? new Resolution("heuristic", targets.iterator().next())
        : new Resolution(targets.isEmpty() ? "unresolved" : "ambiguous", null);
  }

  private static void pythonCandidates(String base, Set<String> files, Set<String> targets) {
    if (files.contains(base + ".py")) targets.add(base + ".py");
    if (files.contains(base + "/__init__.py")) targets.add(base + "/__init__.py");
  }

  private static String relative(String path, String module) {
    var parts = new ArrayList<>(List.of(path.split("/")));
    parts.removeLast();
    for (String part : module.split("/")) {
      if (part.equals("..")) {
        if (parts.isEmpty()) return null;
        parts.removeLast();
      } else if (!part.isEmpty() && !part.equals(".")) parts.add(part);
    }
    return String.join("/", parts);
  }
}
