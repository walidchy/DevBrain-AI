import type { Reading } from "../types.ts";

/** What the report needs from a store. Memory and PostgreSQL both provide it. */
export interface Ledger {
  append(readings: Reading[]): Promise<number>;
  between(from: number, to: number): Promise<Reading[]>;
}
