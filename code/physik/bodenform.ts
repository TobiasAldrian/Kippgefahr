import type { GroundPoint, Vec } from './typen';

const SAMPLE_LENGTH = 0.5;

/**
 * Macht aus wenigen gezeichneten Punkten eine glatte Fahrbahn.
 * Monotone kubische Interpolation: kein Überschwingen, gerade Stücke bleiben gerade.
 */
export function smoothGround(points: GroundPoint[]): Vec[] {
  const result: Vec[] = [[points[0][0], points[0][1]]];
  let spanStart = 0;
  for (let i = 1; i < points.length; i++) {
    if (i < points.length - 1 && points[i][2] !== 'ecke') continue;
    const span = points.slice(spanStart, i + 1).map((p): Vec => [p[0], p[1]]);
    result.push(...sampleSpan(span).slice(1));
    spanStart = i;
  }
  return result;
}

function sampleSpan(p: Vec[]): Vec[] {
  const n = p.length;
  const increasing = p.every((q, i) => i === 0 || q[0] > p[i - 1][0]);
  if (n < 3 || !increasing) return p;

  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) slope.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  const tangent = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    const a = slope[i - 1];
    const b = slope[i];
    tangent.push(a * b <= 0 ? 0 : (2 * a * b) / (a + b));
  }
  tangent.push(slope[n - 2]);

  const out: Vec[] = [p[0]];
  for (let i = 0; i < n - 1; i++) {
    const dx = p[i + 1][0] - p[i][0];
    const steps = Math.max(1, Math.round(dx / SAMPLE_LENGTH));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const y =
        (2 * t3 - 3 * t2 + 1) * p[i][1] +
        (t3 - 2 * t2 + t) * dx * tangent[i] +
        (3 * t2 - 2 * t3) * p[i + 1][1] +
        (t3 - t2) * dx * tangent[i + 1];
      out.push([p[i][0] + t * dx, y]);
    }
  }
  return out;
}

/** Höhe einer Bodenlinie an der Stelle x. */
export function heightOnLine(line: Vec[], x: number): number {
  let lo = 0;
  let hi = line.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (line[mid][0] <= x) lo = mid;
    else hi = mid;
  }
  const [x0, y0] = line[lo];
  const [x1, y1] = line[hi];
  return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}
