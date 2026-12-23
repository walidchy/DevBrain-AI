import type { Reading } from "../types.ts";
import type { Ledger } from "./ledger.ts";

export class MemoryLedger implements Ledger {
  readonly #rows = new Map<string, Reading>();

  async append(readings: Reading[]): Promise<number> {
    const before = this.#rows.size;
    for (const reading of readings) {
      const key = reading.sensor + "@" + reading.timestamp;
      if (!this.#rows.has(key)) this.#rows.set(key, reading);
    }
    return this.#rows.size - before;
  }

  async between(from: number, to: number): Promise<Reading[]> {
    return Array.from(this.#rows.values())
      .filter(({ timestamp }) => timestamp >= from && timestamp < to)
      .sort((a, b) => a.timestamp - b.timestamp);
  }
}
