package dev.devbrain.repository;

import static org.assertj.core.api.Assertions.*;

import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.json.JsonMapper;

class SyntaxParserTest {
  @TempDir Path trusted;
  SyntaxParser parser;
  final String source = "pass\n";
  final RepositoryScanner.FileEntry file =
      new RepositoryScanner.FileEntry(
          UUID.randomUUID(),
          "data; fixture.py",
          "Python",
          5,
          1,
          SourcePolicy.hash(source.getBytes(StandardCharsets.UTF_8)),
          "",
          List.of());

  @BeforeEach
  void setup() throws Exception {
    var proc =
        new ProcessBuilder("python", "-I", "-S", "-c", "import sys; print(sys.executable)").start();
    var exe = new String(proc.getInputStream().readAllBytes(), StandardCharsets.UTF_8).strip();
    assertThat(proc.waitFor()).isZero();
    parser = new SyntaxParser(JsonMapper.builder().build(), trusted.toString(), exe, "");
  }

  void helper(String script) throws Exception {
    Files.writeString(trusted.resolve("python_symbols.py"), script);
  }

  @Test
  void validatesHashBoundsAndParentReferences() throws Exception {
    String output =
        """
        import sys,json,hashlib
        raw=sys.stdin.buffer.read()
        fact={'name':'f','kind':'function','parent':None,'parameters':[],'decorators':[],'start_line':1,'end_line':1}
        print(json.dumps({'status':'ok','parser':'cpython-ast/3.13.test','sha256':hashlib.sha256(raw).hexdigest(),'definitions':[fact],'imports':[],'exports':[]}))
        """;
    helper(output);
    assertThat(parser.parse(file, source).status()).isEqualTo("ok");
    assertThat(parser.parse(file, "changed").status()).isEqualTo("invalid_result");
    helper(output.replace("'end_line':1", "'end_line':2"));
    assertThat(parser.parse(file, source).status()).isEqualTo("invalid_result");
    helper(output.replace("'parent':None", "'parent':1"));
    assertThat(parser.parse(file, source).status()).isEqualTo("invalid_result");
  }

  @Test
  void killsStalledHelpersAndBoundsPipes() throws Exception {
    helper("import time\ntime.sleep(30)");
    assertThat(parser.parse(file, source).status()).isEqualTo("timeout");
    helper("import sys\nsys.stdin.buffer.read()\nsys.stdout.write('a'*262145)");
    assertThat(parser.parse(file, source).status()).isEqualTo("limit_exceeded");
    assertThat(parser.parse(file, " ".repeat(65537)).status()).isEqualTo("limit_exceeded");
  }

  @Test
  void childOnlyReceivesSourceOnStdinAndNoServiceSecrets() throws Exception {
    helper(
        """
        import os,sys
        assert not any(key in os.environ for key in ['DEVBRAIN_ACCESS_TOKEN','SPRING_DATASOURCE_USERNAME','DEVBRAIN_DB_PASSWORD','PYTHONPATH','NODE_OPTIONS'])
        assert len(sys.argv)==1 and sys.stdin.buffer.read()==b'pass\\n'
        print('{"status":"syntax_error"}')
        sys.exit(1)
        """);
    assertThat(parser.parse(file, source).status()).isEqualTo("syntax_error");
  }
}
