# Orbit Ledger

A fictional observatory records readings from field instruments. This small
project parses their frames, calibrates each value, looks for anomalies and
serves a daily report to signed-in observers.

It exists to try DevBrain AI on something harmless. The observatory, the
sensors and every reading are invented.

## Layout

| Path | Contents |
| --- | --- |
| `src` | Parsing, calibration, windows, anomaly checks and the report |
| `src/server` | A small HTTP server with a session check |
| `src/ui` | The dial and the timeline of the report page |
| `tools` | Python helpers that import a day of readings and plot it |
| `migrations` | The two tables behind the ledger |

## Check it

Node 24 runs the TypeScript tests without a build step.

```sh
node --test tests/*.test.ts
python -m unittest discover -s tests
```
