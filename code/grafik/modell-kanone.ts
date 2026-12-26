import { CylinderGeometry, type BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel, paint } from './kloetzchen';

/** Zirkuskanone. Das Rohr dreht sich um den Nullpunkt und zeigt nach rechts, das Gestell bleibt stehen. */
export function cannonGeometry(part: Part): BufferGeometry {
  return part.look === 'gestell' ? carriage(part) : barrel(part);
}

function barrel({ w, h }: Part): BufferGeometry {
  const ring = (radius: number, from: number, to: number, color: string, tip = radius) =>
    paint(new CylinderGeometry(tip, radius, to - from, 18).rotateZ(-Math.PI / 2).translate((from + to) / 2, 0, 0), color);
  const r = h / 2;
  return buildModel(
    [[-1.35, 0, 0, 0.3, 0.3, 0.3, '#ffc928']],
    [
      ring(r * 0.75, -1.2, -0.6, '#c0322d', r * 1.05),
      ring(r * 1.05, -0.6, 0.5, '#e8413b'),
      ring(r * 1.02, 0.5, 1.1, '#ffffff'),
      ring(r, 1.1, 1.8, '#e8413b'),
      ring(r, 1.8, 2.4, '#ffffff'),
      ring(r, 2.4, w - 0.4, '#e8413b'),
      ring(r * 1.18, w - 0.4, w, '#ffc928'),
      ring(r * 0.92, w, w + 0.03, '#22262f'),
    ],
  );
}

function carriage({ h }: Part): BufferGeometry {
  const r = h * 0.62;
  const boxes: ModelBox[] = [[-0.2, -h * 0.34, 0, 2.2, 0.4, 2.7, '#7a4a22']];
  const wheels: BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const z = s * 1.32;
    wheels.push(
      paint(new CylinderGeometry(r, r, 0.24, 18).rotateX(Math.PI / 2).translate(0, 0, z), '#ffc928'),
      paint(new CylinderGeometry(r * 0.76, r * 0.76, 0.28, 18).rotateX(Math.PI / 2).translate(0, 0, z), '#2f7de1'),
    );
    boxes.push([0, 0, z, r * 1.5, r * 0.2, 0.32, '#ffc928'], [0, 0, z, r * 0.2, r * 1.5, 0.32, '#ffc928'], [0, 0, z, r * 0.4, r * 0.4, 0.4, '#e8413b']);
  }
  return buildModel(boxes, wheels);
}
