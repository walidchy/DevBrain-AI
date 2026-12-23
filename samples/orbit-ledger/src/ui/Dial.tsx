import type { SensorSummary } from "../types.ts";
import { format } from "../units.ts";

const start = -210;
const sweep = 240;

function point(degrees: number, radius: number) {
  const angle = (degrees * Math.PI) / 180;
  return [50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle)];
}

/** The last value of a sensor on the scale of its own day. */
export function Dial({ summary }: { summary: SensorSummary }) {
  const { low, high, last, sensor } = summary;
  const share = high > low ? (last.value - low) / (high - low) : 0.5;
  const [x, y] = point(start + sweep * share, 34);
  return (
    <figure className="dial">
      <svg viewBox="0 0 100 100" role="img" aria-label={sensor}>
        <circle cx="50" cy="50" r="42" className="dial-face" />
        <line x1="50" y1="50" x2={x} y2={y} className="dial-hand" />
      </svg>
      <figcaption>
        {format(last.value, last.unit)}
        <small>
          {format(low, last.unit)} to {format(high, last.unit)}
        </small>
      </figcaption>
    </figure>
  );
}
