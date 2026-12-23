"""Imports a day of frames into the ledger."""

import argparse
import sys
from collections import Counter
from pathlib import Path

from .calibration import Calibration, calibrate
from .frames import parse

OFFSETS = {
    "north-mast": Calibration(offset=0.7),
    "dome": Calibration(gain=1.02),
    "barometer": Calibration(offset=-1.5),
}


def import_day(
    source: Path,
    connect,
    *,
    since: int = 0,
    dry_run: bool = False,
) -> Counter:
    """Read one file, calibrate each frame and store the readings in batches."""
    counts: Counter = Counter()
    seen: set[tuple[str, int]] = set()
    batch: list[tuple] = []

    def flush(cursor) -> None:
        if not batch:
            return
        cursor.executemany(
            """
            INSERT INTO reading (sensor, taken_at, raw, value)
            VALUES (%s, to_timestamp(%s), %s, %s)
            ON CONFLICT DO NOTHING
            """,
            batch,
        )
        counts["stored"] += len(batch)
        batch.clear()

    with source.open(encoding="utf-8") as lines, connect() as connection:
        cursor = connection.cursor()
        for number, line in enumerate(lines, start=1):
            if not line.strip():
                continue

            frame = parse(line)
            if frame is None:
                counts["rejected"] += 1
                print(f"line {number}: checksum differs", file=sys.stderr)
                continue

            if frame.timestamp < since:
                counts["older"] += 1
                continue

            key = (frame.sensor, frame.timestamp)
            if key in seen:
                counts["repeated"] += 1
                continue
            seen.add(key)

            calibration = OFFSETS.get(frame.sensor, Calibration())
            value = calibrate(frame.value, calibration)
            if dry_run:
                counts["checked"] += 1
                continue

            batch.append((frame.sensor, frame.timestamp, frame.value, value))
            if len(batch) == 500:
                flush(cursor)

        if not dry_run:
            flush(cursor)
            connection.commit()

    return counts


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--since", type=int, default=0)
    parser.add_argument("--dry-run", action="store_true")
    options = parser.parse_args()

    import psycopg

    counts = import_day(
        options.source,
        lambda: psycopg.connect("dbname=ledger"),
        since=options.since,
        dry_run=options.dry_run,
    )
    for name, count in counts.items():
        print(f"{name:>9}  {count}")


if __name__ == "__main__":
    main()
