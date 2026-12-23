export type Box = { x: number; y: number; width: number; height: number };
type Weighted = { weight: number };

const worst = (row: number[], side: number, sum: number) => {
  const s2 = sum * sum,
    w2 = side * side;
  return Math.max((w2 * Math.max(...row)) / s2, s2 / (w2 * Math.min(...row)));
};

/** Squarified treemap (Bruls, Huizing and van Wijk): rows of near-square boxes. */
export function squarify<T extends Weighted>(
  items: T[],
  area: Box,
): (T & Box)[] {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  if (!total || area.width <= 0 || area.height <= 0) return [];
  const scale = (area.width * area.height) / total;
  const queue = items
    .filter((item) => item.weight > 0)
    .toSorted((a, b) => b.weight - a.weight);
  const placed: (T & Box)[] = [];
  let { x, y, width, height } = area;
  let start = 0;
  while (start < queue.length) {
    const side = Math.min(width, height);
    const row: number[] = [];
    let sum = 0,
      end = start;
    while (end < queue.length) {
      const next = queue[end].weight * scale;
      if (
        row.length &&
        worst([...row, next], side, sum + next) > worst(row, side, sum)
      )
        break;
      row.push(next);
      sum += next;
      end += 1;
    }
    const depth = sum / side;
    let offset = 0;
    for (let i = 0; i < row.length; i += 1) {
      const length = row[i] / depth;
      placed.push({
        ...queue[start + i],
        ...(width >= height
          ? { x, y: y + offset, width: depth, height: length }
          : { x: x + offset, y, width: length, height: depth }),
      });
      offset += length;
    }
    if (width >= height) {
      x += depth;
      width -= depth;
    } else {
      y += depth;
      height -= depth;
    }
    start = end;
  }
  return placed;
}
