import { BoxGeometry, type BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import { buildModel, paint } from './kloetzchen';

const SEGMENTS = 36;
const WIDTH = 2.8;
const THICKNESS = 0.3;
/** So weit weicht die Abfahrt nach hinten aus, damit sie die Einfahrt nicht versperrt. */
const SHIFT = 4.2;

/** Bunter Ring. Der Nullpunkt ist die Mitte, die linke Hälfte liegt unten hinter der Fahrbahn. */
export function loopGeometry({ w }: Part): BufferGeometry {
  const r = w / 2;
  const pieces: BufferGeometry[] = [];
  const length = (2 * Math.PI * (r + THICKNESS)) / SEGMENTS + 0.05;
  for (let i = 0; i < SEGMENTS; i++) {
    const t = (i + 0.5) / SEGMENTS;
    const a = 2 * Math.PI * t;
    const z = t < 0.5 ? 0 : -SHIFT * smooth((t - 0.5) * 2);
    const slab = (depth: number, height: number, distance: number, color: string) =>
      paint(
        new BoxGeometry(length, height, depth)
          .translate(0, -distance, z)
          .rotateZ(a),
        color,
      );
    pieces.push(slab(WIDTH, THICKNESS, r + THICKNESS / 2, i % 2 ? '#ffffff' : '#e8413b'));
    for (const s of [-1, 1]) pieces.push(slab(0.16, 0.5, r + 0.1, '#ffc928').translate(0, 0, (s * WIDTH) / 2));
  }
  // Stützen hinter der Fahrbahn.
  const posts = [-1, 1].map((s) => paint(new BoxGeometry(0.5, 2 * r, 0.5).translate(s * r * 0.92, -r * 0.6, -5), '#5c6675'));
  return buildModel([[0, r * 0.35, -5, r * 2.1, 0.4, 0.4, '#5c6675']], [...pieces, ...posts]);
}

const smooth = (t: number) => t * t * (3 - 2 * t);
