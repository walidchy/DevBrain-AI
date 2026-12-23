import type { Reading, Unit } from "../types.ts";
import type { Ledger } from "./ledger.ts";

export interface Queryable {
  query<Row>(text: string, values: unknown[]): Promise<{ rows: Row[] }>;
}

interface Row {
  sensor: string;
  taken: string;
  value: number;
  unit: Unit;
}

export class PostgresLedger implements Ledger {
  readonly #db: Queryable;

  constructor(db: Queryable) {
    this.#db = db;
  }

  async append(readings: Reading[]): Promise<number> {
    if (!readings.length) return 0;
    const { rows } = await this.#db.query<{ sensor: string }>(
      `INSERT INTO reading (sensor, taken_at, raw, value)
       SELECT sensor, to_timestamp(taken), raw, raw * s.gain + s.shift
       FROM unnest($1::text[], $2::bigint[], $3::float8[])
            AS incoming (sensor, taken, raw)
       JOIN sensor s ON s.id = incoming.sensor
       ON CONFLICT DO NOTHING
       RETURNING sensor`,
      [
        readings.map((reading) => reading.sensor),
        readings.map((reading) => reading.timestamp),
        readings.map((reading) => reading.value),
      ],
    );
    return rows.length;
  }

  async between(from: number, to: number): Promise<Reading[]> {
    const { rows } = await this.#db.query<Row>(
      `SELECT r.sensor, extract(epoch FROM r.taken_at)::bigint AS taken,
              r.value, s.unit
       FROM reading r JOIN sensor s ON s.id = r.sensor
       WHERE r.taken_at >= to_timestamp($1) AND r.taken_at < to_timestamp($2)
       ORDER BY r.taken_at`,
      [from, to],
    );
    return rows.map(({ taken, ...row }) => ({
      ...row,
      timestamp: Number(taken),
    }));
  }
}
