import { CylinderGeometry, type BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel, paint } from './kloetzchen';

/** Plattgedrücktes Auto: Lack, eingedrückte Scheiben, Stoßstangen und krumme Räder. */
export function scrapGeometry({ w, h, look }: Part): BufferGeometry {
  const [color, hanging] = look!.split(' ');
  const d = 3;
  const boxes: ModelBox[] = [
    [0, -h * 0.12, 0, w, h * 0.5, d, color],
    [-w * 0.04, h * 0.3, 0, w * 0.66, h * 0.4, d * 0.94, color],
    [0, h * 0.13, 0, w * 0.97, h * 0.1, d + 0.04, '#39404d'],
    [0, -h * 0.4, 0, w * 0.94, h * 0.2, d * 0.96, '#39404d'],
  ];
  for (const z of [d / 2, -d / 2]) {
    boxes.push(
      [-w * 0.2, h * 0.29, z - Math.sign(z) * 0.07, w * 0.24, h * 0.2, 0.12, '#a8d8ef'],
      [w * 0.12, h * 0.27, z - Math.sign(z) * 0.07, w * 0.26, h * 0.17, 0.12, '#8cc4e0'],
      [-w * 0.31, -h * 0.3, z, w * 0.17, h * 0.34, 0.16, '#22262f'],
      [w * 0.31, -h * 0.32, z, w * 0.19, h * 0.3, 0.16, '#22262f'],
      [-w * 0.31, -h * 0.3, z, w * 0.07, h * 0.15, 0.22, '#c5ced8'],
      [w * 0.31, -h * 0.32, z, w * 0.08, h * 0.13, 0.22, '#c5ced8'],
      [w * 0.05, -h * 0.05, z, w * 0.2, h * 0.16, 0.06, '#b0623a'],
    );
  }
  for (const side of [-1, 1]) boxes.push([side * (w / 2 - 0.05), -h * 0.2, 0, 0.12, h * 0.16, d * 0.9, '#d5dce4']);
  if (hanging) {
    boxes.push(
      [0, h / 2 + 0.16, 0, 1.7, 0.34, 1.7, '#4c5563'],
      [0, h / 2 + 0.4, 0, 0.9, 0.24, 0.9, '#e8413b'],
      [0, h / 2 + 10, 0, 0.14, 19, 0.14, '#39404d'],
    );
  }
  return buildModel(boxes);
}

/** Zwei Altreifen nebeneinander, die gemeinsam rollen. */
export function tireGeometry({ w }: Part): BufferGeometry {
  const r = w / 2;
  const pieces: BufferGeometry[] = [];
  const boxes: ModelBox[] = [];
  for (const z of [-0.75, 0.75]) {
    pieces.push(
      paint(new CylinderGeometry(r, r, 0.7, 12).rotateX(Math.PI / 2).translate(0, 0, z), '#343946'),
      paint(new CylinderGeometry(r * 0.55, r * 0.55, 0.74, 10).rotateX(Math.PI / 2).translate(0, 0, z), '#59616f'),
    );
    boxes.push([0, 0, z, r * 0.9, r * 0.16, 0.8, '#454c5a']);
  }
  return buildModel(boxes, pieces);
}
