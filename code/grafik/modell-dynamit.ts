import type { BufferGeometry } from 'three';
import { LID } from '../physik/objekt-dynamit';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel } from './kloetzchen';

/** So hoch über der Mitte der Kiste brennt die Lunte. */
export const FUSE_TIP = 0.95;
/** So weit unter dem Deckel steht die Kiste im Schacht. */
export const SHAFT_DROP = 0.85;

export function dynamiteGeometry({ look }: Part): BufferGeometry {
  if (look !== 'deckel') return buildModel(crate(0));
  const boxes = crate(-SHAFT_DROP);
  const { w, h } = LID;
  boxes.push([0, 0, 0, w - 0.06, h, 3.3, '#7f8c9d'], [0, -h * 0.7, 0, w * 0.5, 0.2, 2.4, '#5c6675']);
  const n = 8;
  for (let i = 0; i < n; i++) boxes.push([-w / 2 + (w / n) * (i + 0.5), 0, 1.68, w / n - 0.02, h * 0.8, 0.06, i % 2 ? '#2b2f3a' : '#ffc928']);
  // Pfeil nach oben auf dem Deckel.
  boxes.push([0, h / 2, 0.2, 0.4, 0.05, 1.3, '#ffffff'], [0, h / 2, -0.5, 1.1, 0.05, 0.4, '#ffffff']);
  return buildModel(boxes);
}

/** Bündel roter Stangen mit Lunte, in einer offenen Holzkiste. */
function crate(y: number): ModelBox[] {
  const boxes: ModelBox[] = [
    [0, y - 0.38, 0, 0.92, 0.34, 1.7, '#a96a30'],
    [0, y - 0.38, 0.86, 0.7, 0.2, 0.05, '#ffd23f'],
    [0, y + 0.08, 0, 0.9, 0.16, 1.62, '#2b2f3a'],
    [0, y + 0.66, 0, 0.09, 0.42, 0.09, '#fff3b0'],
  ];
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 5; k++) boxes.push([(i - 1) * 0.28, y + 0.14, (k - 2) * 0.31, 0.25, 0.8, 0.27, (i + k) % 2 ? '#e8413b' : '#cf2f2a']);
  }
  return boxes;
}

/** Felsbrocken mit Kanten und Rissen: sieht so aus, als bräuchte er mehr als einen Schubs. */
export function rockGeometry({ w, h }: Part): BufferGeometry {
  return buildModel([
    [0, 0, -0.4, w * 0.96, h * 0.86, 3.6, '#8b7f9f'],
    [w * 0.04, 0, -0.3, w * 0.8, h, 3.2, '#9b8fb0'],
    [-w * 0.06, h * 0.05, 0.1, w * 0.7, h * 0.7, 3.4, '#a99dbd'],
    [w * 0.2, -h * 0.2, 1.8, w * 0.3, h * 0.26, 0.1, '#7a6f8e'],
    [-w * 0.22, h * 0.18, 1.8, w * 0.24, h * 0.16, 0.1, '#beb3cf'],
    [w * 0.02, h * 0.12, 1.82, 0.08, h * 0.34, 0.06, '#5b5170'],
    [w * 0.1, -h * 0.04, 1.82, w * 0.18, 0.08, 0.06, '#5b5170'],
  ]);
}
