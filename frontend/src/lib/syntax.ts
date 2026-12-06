export type Span = { name: string; start_line: number; end_line: number };
export type Definition = Span & {
  kind: string;
  parent: number | null;
  method?: boolean;
  parameters: { name: string; annotation?: string | null }[];
  returns: string | null;
  decorators: string[];
};
export type Hit = Span & {
  file_id: string;
  hash: string;
  path: string;
  kind: string;
  symbol_id: number;
};
export type Binding = Span & { module: string | null; alias: string | null };
export type FileSyntax = {
  hash: string;
  status: string;
  facts: null | {
    parser: string;
    definitions: Definition[];
    imports: Binding[];
    exports: Binding[];
  };
};
export type SyntaxSummary = {
  metrics: {
    analyzed: number;
    symbols: number;
    classes: number;
    functions: number;
    interfaces: number;
    imports: number;
    languages: string[];
  };
  runs: {
    supported: number;
    unsupported: number;
    processed: number;
    reused: number;
    failures: number;
    duration_ms: number;
    state: string;
    finished_at: string | null;
  }[];
  outcomes: { status: string; files: number }[];
  last_success: { finished_at: string | null };
};
