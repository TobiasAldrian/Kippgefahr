import { IcosahedronGeometry, type BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel, paint } from './kloetzchen';

/** Flacher als rund, damit die Riesenkugel der Kamera nicht zu nahe kommt. */
const FLATTEN = 0.55;

/** Schneekugel, die schon einiges eingesammelt hat. Daran sieht man, dass sie rollt. */
export function ballGeometry({ w }: Part): BufferGeometry {
  const r = w / 2;
  const ball = paint(new IcosahedronGeometry(r, 2).scale(1, 1, FLATTEN), '#e2efff');
  const face = (x: number, y: number) => Math.sqrt(Math.max(0, 1 - x * x - y * y)) * r * FLATTEN;
  const stuck: [x: number, y: number, w: number, h: number, color: string][] = [
    [0.45, 0.3, 0.3, 0.2, '#d3e6f5'],
    [-0.5, 0.15, 0.24, 0.3, '#d3e6f5'],
    [0.05, -0.55, 0.34, 0.18, '#d3e6f5'],
    [-0.12, 0.6, 0.26, 0.2, '#e3f0fa'],
    // Ein Ski, ein Schal und ein Tannenbäumchen.
    [0.1, 0.12, 0.62, 0.05, '#e8413b'],
    [-0.35, -0.3, 0.1, 0.34, '#2f7de1'],
    [0.55, -0.25, 0.2, 0.2, '#2f8f6b'],
    [0.55, -0.12, 0.1, 0.1, '#3a9f78'],
  ];
  return buildModel(
    stuck.map(([x, y, sw, sh, color]): ModelBox => [x * r, y * r, face(x, y) - 0.05, sw * r, sh * r, 0.4, color]),
    [ball],
  );
}
