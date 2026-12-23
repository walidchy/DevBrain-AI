# Calibration

Each instrument has an offset and a gain. `calibrate` applies the gain first
and adds the offset after it, so an offset is always written in the unit of
the reading.

The temperature probes of the north mast read seven tenths too low. Their
offset is `0.7`.

A reading keeps its raw value. The ledger stores both numbers, which makes a
wrong calibration easy to repair.
