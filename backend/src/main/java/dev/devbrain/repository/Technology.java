package dev.devbrain.repository;

import java.io.StringReader;
import java.util.*;
import java.util.regex.Pattern;
import javax.xml.parsers.DocumentBuilderFactory;
import org.xml.sax.InputSource;
import tools.jackson.databind.*;

record Technology(String name, String evidence, String confidence) {
  private static final Map<String, String> PACKAGES =
      Map.of(
          "react",
          "React",
          "next",
          "Next.js",
          "vue",
          "Vue.js",
          "express",
          "Express.js",
          "laravel/framework",
          "Laravel",
          "pg",
          "PostgreSQL",
          "postgres",
          "PostgreSQL");

  static List<Technology> detect(
      String path, String language, String content, ObjectMapper mapper) {
    var hits = new ArrayList<Technology>();
    String file = path.substring(path.lastIndexOf('/') + 1);
    if (Set.of("Java", "Python", "PHP", "JavaScript", "TypeScript").contains(language))
      hits.add(
          new Technology(
              language, "Source extension: " + file.substring(file.lastIndexOf('.')), "Confirmed"));
    if (file.equals("package.json") || file.equals("composer.json")) {
      try {
        JsonNode json = mapper.readTree(content);
        for (String group :
            file.equals("composer.json")
                ? List.of("require", "require-dev")
                : List.of("dependencies", "devDependencies", "peerDependencies"))
          PACKAGES.forEach(
              (dep, tech) -> {
                if (json.path(group).has(dep))
                  hits.add(new Technology(tech, path + " · " + group + "/" + dep, "Confirmed"));
              });
      } catch (RuntimeException ignored) {
        /* Malformed manifests supply no dependency evidence. */
      }
    }
    if (file.matches("requirements[^/]*\\.txt") || file.equals("pyproject.toml")) {
      for (String dep :
          List.of("fastapi", "flask", "psycopg", "psycopg2", "psycopg2-binary", "asyncpg")) {
        boolean requirements = file.endsWith(".txt");
        String pattern =
            requirements
                ? "(?im)^\\s*" + dep + "(?=\\s*(?:[=<>!~;#\\[]|$))"
                : "(?im)[\"']" + dep + "(?=[\"'=<>!~;\\[\\s])";
        if (Pattern.compile(pattern).matcher(content).find())
          hits.add(
              new Technology(
                  dep.equals("fastapi") ? "FastAPI" : dep.equals("flask") ? "Flask" : "PostgreSQL",
                  path + " · " + dep,
                  requirements ? "Confirmed" : "Heuristic"));
      }
    }
    if (file.equals("pom.xml")) {
      try {
        var factory = DocumentBuilderFactory.newInstance();
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        var doc = factory.newDocumentBuilder().parse(new InputSource(new StringReader(content)));
        var groups = doc.getElementsByTagName("groupId");
        for (int i = 0; i < groups.getLength(); i++) {
          String g = groups.item(i).getTextContent().strip();
          if (g.equals("org.springframework.boot") || g.equals("org.postgresql"))
            hits.add(
                new Technology(
                    g.endsWith("boot") ? "Spring Boot" : "PostgreSQL",
                    path + " · " + g,
                    "Confirmed"));
        }
      } catch (Exception ignored) {
        /* Unreadable XML cannot confirm a dependency. */
      }
    }
    if (file.startsWith("Dockerfile") || file.matches("(docker-)?compose(\\.[\\w-]+)?\\.ya?ml"))
      hits.add(new Technology("Docker", path, "Confirmed"));
    if (path.startsWith(".github/workflows/") && file.matches(".+\\.ya?ml"))
      hits.add(new Technology("GitHub Actions", path, "Confirmed"));
    if (file.matches(".*\\.(properties|ya?ml|toml|php)")
        && Pattern.compile("(?i)jdbc:postgresql:|image:\\s*['\"]?postgres[:@]|['\"]pgsql['\"]")
            .matcher(content)
            .find())
      hits.add(new Technology("PostgreSQL", path + " · configuration signature", "Heuristic"));
    return hits.stream().distinct().toList();
  }
}
