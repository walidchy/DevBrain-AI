"""Reads the text frames described in docs/frames.md."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Frame:
    sensor: str
    timestamp: int
    value: float
    unit: str


def checksum(body: str) -> str:
    return f"{sum(map(ord, body)) % 256:02x}"


def parse(line: str) -> Frame | None:
    body, _, expected = line.strip().rpartition(";")
    if not body or checksum(body) != expected:
        return None
    sensor, taken, amount = body.split(";")
    number = amount.rstrip("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ/")
    return Frame(sensor, int(taken), float(number), amount[len(number):])
