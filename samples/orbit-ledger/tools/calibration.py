"""The calibration of src/calibration.ts, for notebooks and one-off imports."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Calibration:
    gain: float = 1.0
    offset: float = 0.0


def calibrate(raw: float, calibration: Calibration = Calibration()) -> float:
    """Apply the gain, then add the offset."""
    return raw * calibration.gain + calibration.offset
