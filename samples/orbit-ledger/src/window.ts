import type { Reading } from "./types.ts";

/** Keeps the newest readings of one sensor, in the order in which they arrived. */
export class SlidingWindow {
  readonly #size: number;
  readonly #readings: Reading[] = [];

  constructor(size: number) {
    if (size < 1) throw new RangeError("A window holds at least one reading.");
    this.#size = size;
  }

  push(reading: Reading): void {
    this.#readings.push(reading);
    if (this.#readings.length > this.#size) this.#readings.shift();
  }

  get values(): number[] {
    return this.#readings.map((reading) => reading.value);
  }

  get full(): boolean {
    return this.#readings.length === this.#size;
  }
}
