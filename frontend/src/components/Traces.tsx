"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type Point = { x: number; y: number };
type Trace = { key: string; d: string; ends: [Point, Point]; lit: boolean };
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/** An orthogonal line with rounded corners, like a trace on a circuit board. */
function step({ x: x1, y: y1 }: Point, { x: x2, y: y2 }: Point, turn: number) {
  const drop = y2 - y1;
  if (Math.abs(drop) < 1) return `M${x1} ${y1}H${x2}`;
  const r = Math.min(
    7,
    Math.abs(drop) / 2,
    Math.abs(turn - x1),
    Math.abs(x2 - turn),
  );
  const down = Math.sign(drop);
  return [
    `M${x1} ${y1}`,
    `H${turn - r}`,
    `Q${turn} ${y1} ${turn} ${y1 + r * down}`,
    `V${y2 - r * down}`,
    `Q${turn} ${y2} ${turn + r} ${y2}`,
    `H${x2}`,
  ].join("");
}

/**
 * Draws a line from every `data-trace="in"` element to `data-trace="root"` and
 * from the root to every `data-trace="out"` element. The elements stay ordinary
 * markup, so the lines only repeat what the lists already say.
 */
export default function Traces({
  children,
  className = "",
  watch,
}: {
  children: ReactNode;
  className?: string;
  watch: unknown;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [traces, draw] = useState<Trace[]>([]);
  const measure = useCallback(() => {
    const element = host.current;
    const root = element?.querySelector<HTMLElement>('[data-trace="root"]');
    if (!element || !root) return draw([]);
    const box = element.getBoundingClientRect();
    const place = (node: Element) => {
      const r = node.getBoundingClientRect();
      return {
        left: r.left - box.left,
        right: r.right - box.left,
        top: r.top - box.top,
        height: r.height,
        middle: r.top - box.top + r.height / 2,
      };
    };
    const center = place(root);
    const next: Trace[] = [];
    for (const side of ["in", "out"] as const) {
      const nodes = [
        ...element.querySelectorAll<HTMLElement>(`[data-trace="${side}"]`),
      ];
      const boxes = nodes.map(place);
      const channel =
        side === "in"
          ? Math.min(...boxes.map((b) => center.left - b.right))
          : Math.min(...boxes.map((b) => b.left - center.right));
      if (!nodes.length || channel < 20) continue;
      const ports = boxes.map(
        (_, i) => center.top + (center.height * (i + 1)) / (nodes.length + 1),
      );
      nodes.forEach((node, i) => {
        // Lines that start further from the root turn closer to it. No two cross.
        const above = boxes.filter((b, j) => b.middle < ports[j]).length;
        const rank = boxes[i].middle < ports[i] ? above - i : i - above + 1;
        const share = Math.min(0.86, 0.14 + (0.72 * rank) / (nodes.length + 1));
        const start: Point =
          side === "in"
            ? { x: boxes[i].right, y: boxes[i].middle }
            : { x: center.right, y: ports[i] };
        const end: Point =
          side === "in"
            ? { x: center.left, y: ports[i] }
            : { x: boxes[i].left, y: boxes[i].middle };
        const width = end.x - start.x;
        const turn = start.x + width * (side === "in" ? share : 1 - share);
        next.push({
          key: side + i,
          d: step(start, end, turn),
          ends: [start, end],
          lit: node.dataset.lit === "true",
        });
      });
    }
    draw(next);
  }, []);
  useIsomorphicLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    const element = host.current!;
    observer.observe(element);
    element
      .querySelectorAll("[data-trace]")
      .forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [measure, watch]);
  return (
    <div ref={host} className={"traces " + className}>
      <svg aria-hidden="true">
        {traces.map(({ key, d, ends, lit }) => (
          <g key={key} data-lit={lit}>
            <path d={d} />
            <path d={d} className="pulse" pathLength={100} />
            {ends.map((end, i) => (
              <circle key={i} cx={end.x} cy={end.y} r={i ? 3 : 2} />
            ))}
          </g>
        ))}
      </svg>
      {children}
    </div>
  );
}
